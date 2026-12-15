import { createConnection } from "node:net";

const CHUNK_BYTES = 64 * 1024;
const MAX_RESPONSE_BYTES = 4096;
const DEFAULT_TIMEOUT_MS = 10_000;

export type ScanResult =
  | { status: "clean" }
  | { status: "infected"; signature: string }
  | { status: "unavailable" };

export async function scanWithClamAV(
  bytes: Buffer,
  options: {
    host?: string;
    port?: number;
    timeoutMs?: number;
  } = {},
): Promise<ScanResult> {
  const host = options.host ?? process.env.CLAMAV_HOST;
  const port = options.port ?? Number.parseInt(process.env.CLAMAV_PORT ?? "3310", 10);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535)
    return { status: "unavailable" };

  return new Promise((resolve) => {
    let response = Buffer.alloc(0);
    let settled = false;
    const socket = createConnection({ host, port });
    const finish = (result: ScanResult) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => {
      socket.write(Buffer.from("zINSTREAM\0", "ascii"));
      for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTES) {
        const chunk = bytes.subarray(offset, Math.min(offset + CHUNK_BYTES, bytes.length));
        const length = Buffer.allocUnsafe(4);
        length.writeUInt32BE(chunk.length, 0);
        socket.write(length);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });
    socket.on("data", (chunk: Buffer) => {
      response = Buffer.concat([response, chunk]);
      if (response.length > MAX_RESPONSE_BYTES)
        return finish({ status: "unavailable" });
      if (!response.includes(0)) return;
      const message = response.toString("utf8").split("\0", 1)[0].trim();
      if (message.endsWith(" OK")) return finish({ status: "clean" });
      const infected = message.match(/stream:\s*(.+?)\s+FOUND$/i);
      if (infected) return finish({ status: "infected", signature: infected[1] });
      finish({ status: "unavailable" });
    });
    socket.once("timeout", () => finish({ status: "unavailable" }));
    socket.once("error", () => finish({ status: "unavailable" }));
    socket.once("close", () => {
      if (!settled) finish({ status: "unavailable" });
    });
  });
}
