import { describe, expect, it } from "vitest";
import { deflateSync } from "node:zlib";
import { readArticleHtml, sanitizeArticleHtml } from "../lib/article-content";
import {
  hasActivePdfContent,
  isValidMediaFile,
  safeOriginalFilename,
} from "../lib/media-validation";

describe("article rich text sanitization", () => {
  it("preserves supported editorial markup and caption structure", () => {
    const html = sanitizeArticleHtml(
      '<h2>Sejarah</h2><p><strong>Angklung</strong> dimainkan bersama.</p><figure><img src="https://cdn.galung.id/angklung.jpg" alt="Angklung"><figcaption>Latihan musik.</figcaption></figure><ol><li>Satu</li></ol>',
    );
    expect(html).toContain("<h2>Sejarah</h2>");
    expect(html).toContain("<strong>Angklung</strong>");
    expect(html).toContain("<figcaption>Latihan musik.</figcaption>");
    expect(html).toContain("<ol>");
  });

  it("removes executable markup, event handlers, and unsafe links", () => {
    const html = sanitizeArticleHtml(
      '<p onclick="alert(1)">Aman</p><script>alert(1)</script><a href="javascript:alert(1)">tautan</a><img src="x" onerror="alert(1)">',
    );
    expect(html).toContain("<p>Aman</p>");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
  });

  it("reads sanitized HTML from current and legacy content shapes", () => {
    expect(readArticleHtml({ html: "<p>Artikel</p><script>alert(1)</script>" })).toBe(
      "<p>Artikel</p>",
    );
    expect(readArticleHtml("<p>Legacy</p>")).toBe("<p>Legacy</p>");
    expect(readArticleHtml([{ text: "Legacy block" }])).toBe("");
  });
});

describe("media upload validation", () => {
  it("checks image container signatures and rejects MIME spoofing", () => {
    const png = Buffer.alloc(24);
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png, 0);
    png.write("IHDR", 12, "ascii");
    png.writeUInt32BE(1, 16);
    png.writeUInt32BE(1, 20);
    expect(isValidMediaFile(png, "image/png")).toBe(true);
    expect(isValidMediaFile(Buffer.from("<svg></svg>"), "image/png")).toBe(false);
    expect(isValidMediaFile(Buffer.from("%PDF-1.7"), "image/png")).toBe(false);
  });

  it("rejects malformed PDFs and documents with active content markers", () => {
    const safePdf = Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF");
    const scriptedPdf = Buffer.from("%PDF-1.7\n1 0 obj << /OpenAction 2 0 R >> endobj\n%%EOF");
    const eicarPdf = Buffer.from(
      "%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\nEICAR-STANDARD-ANTIVIRUS-TEST-FILE\n%%EOF",
    );
    const escapedActionPdf = Buffer.from(
      "%PDF-1.7\n1 0 obj << /Open#41ction 2 0 R >> endobj\n%%EOF",
    );
    const compressedPayload = deflateSync(Buffer.from("<< /JavaScript (app.alert(1)) >>"));
    const compressedActionPdf = Buffer.concat([
      Buffer.from(
        `%PDF-1.7\n1 0 obj << /Filter /FlateDecode /Length ${compressedPayload.length} >>\nstream\n`,
      ),
      compressedPayload,
      Buffer.from("\nendstream\n%%EOF"),
    ]);
    expect(isValidMediaFile(safePdf, "application/pdf")).toBe(true);
    expect(isValidMediaFile(scriptedPdf, "application/pdf")).toBe(false);
    expect(isValidMediaFile(eicarPdf, "application/pdf")).toBe(false);
    expect(isValidMediaFile(escapedActionPdf, "application/pdf")).toBe(false);
    expect(isValidMediaFile(compressedActionPdf, "application/pdf")).toBe(false);
    expect(hasActivePdfContent(scriptedPdf)).toBe(true);
    expect(isValidMediaFile(Buffer.from("%PDF-1.7 no eof"), "application/pdf")).toBe(false);
  });

  it("normalizes submitted filenames and rejects path or control only names", () => {
    expect(safeOriginalFilename("C:\\fakepath\\angklung.png")).toBe("angklung.png");
    expect(safeOriginalFilename("../angklung.png")).toBe("angklung.png");
    expect(safeOriginalFilename("..")).toBeNull();
    expect(safeOriginalFilename("bad\nname.pdf")).toBeNull();
  });
});
