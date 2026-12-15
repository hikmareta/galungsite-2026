import { inflateSync } from "node:zlib";

// Leave room for multipart boundaries under Vercel Functions' 4.5 MiB body limit.
export const MAX_MEDIA_BYTES = 4 * 1024 * 1024;
export const EICAR_SIGNATURE = Buffer.from("EICAR-STANDARD-ANTIVIRUS-TEST-FILE");
export const hasEicarSignature = (bytes: Buffer) => bytes.includes(EICAR_SIGNATURE);

export const MIME_EXTENSIONS: Readonly<Record<string, readonly string[]>> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
};

const PDF_ACTIVE_CONTENT = [
  /\/(?:javascript|js)(?=[\s/<>\[\](){}%])/i,
  /\/openaction(?=[\s/<>\[\](){}%])/i,
  /\/aa(?=[\s/<>\[\](){}%])/i,
  /\/launch(?=[\s/<>\[\](){}%])/i,
  /\/embeddedfiles?(?=[\s/<>\[\](){}%])/i,
  /\/richmedia(?=[\s/<>\[\](){}%])/i,
  /\/xfa(?=[\s/<>\[\](){}%])/i,
  /\/submitform(?=[\s/<>\[\](){}%])/i,
  /\/importdata(?=[\s/<>\[\](){}%])/i,
  /\/gotor(?=[\s/<>\[\](){}%])/i,
];

function canonicalPdfText(source: string) {
  const withoutComments = source.replace(/%[^\r\n]*/g, "");
  const unescapedNames = withoutComments.replace(/#([a-f0-9]{2})/gi, (_match, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  );
  return unescapedNames;
}

export function hasActivePdfContent(bytes: Buffer) {
  const source = bytes.toString("latin1");
  if (source.includes("EICAR-STANDARD-ANTIVIRUS-TEST-FILE")) return true;
  const hasActiveContent = (candidate: string) => {
    const canonical = canonicalPdfText(candidate);
    return PDF_ACTIVE_CONTENT.some((pattern) => pattern.test(canonical));
  };
  if (hasActiveContent(source)) return true;

  let inspectedBytes = 0;
  const streamMarkers = /stream\r?\n/g;
  for (const marker of source.matchAll(streamMarkers)) {
    const streamStart = marker.index! + marker[0].length;
    const streamEnd = source.indexOf("endstream", streamStart);
    if (streamEnd < 0) return true;
    const dictionary = source.slice(Math.max(0, marker.index! - 4096), marker.index);
    if (!/\/FlateDecode\b/.test(dictionary)) continue;
    if (/\/(?:ASCII85Decode|ASCIIHexDecode|LZWDecode)\b/.test(dictionary)) return true;
    const compressed = Buffer.from(
      source.slice(streamStart, streamEnd).replace(/[\r\n]+$/, ""),
      "latin1",
    );
    try {
      const expanded = inflateSync(compressed, { maxOutputLength: 8 * 1024 * 1024 });
      inspectedBytes += expanded.length;
      if (inspectedBytes > 16 * 1024 * 1024 || hasActiveContent(expanded.toString("latin1")))
        return true;
    } catch {
      return true;
    }
  }
  return false;
}

export function isValidMediaFile(bytes: Buffer, mime: string) {
  if (bytes.includes(EICAR_SIGNATURE)) return false;
  if (mime === "image/jpeg")
    return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png")
    return (
      bytes.length >= 24 &&
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      bytes.toString("ascii", 12, 16) === "IHDR" &&
      bytes.readUInt32BE(16) > 0 &&
      bytes.readUInt32BE(20) > 0
    );
  if (mime === "image/webp")
    return (
      bytes.length >= 16 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.readUInt32LE(4) + 8 <= bytes.length &&
      bytes.toString("ascii", 8, 12) === "WEBP" &&
      ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16))
    );
  if (mime === "application/pdf") {
    const header = bytes.toString("ascii", 0, Math.min(bytes.length, 1024));
    const tail = bytes.toString("ascii", Math.max(0, bytes.length - 2048));
    return (
      bytes.length >= 16 &&
      /^%PDF-[1-2]\.[0-9]/.test(header) &&
      tail.includes("%%EOF") &&
      !hasActivePdfContent(bytes)
    );
  }
  return false;
}

export function safeOriginalFilename(input: string) {
  const filename = input.split(/[\\/]/).pop() ?? "";
  if (
    !filename ||
    filename.length > 255 ||
    /[\u0000-\u001f\u007f]/.test(filename) ||
    filename === "." ||
    filename === ".."
  )
    return null;
  return filename;
}
