import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { isSafeContentUrl, validatePageSections } from "@galung/types";
import { PageSections } from "@galung/ui";

describe("page builder content schema", () => {
  it("accepts configured sections with structured repeaters", () => {
    const result = validatePageSections([
      { type: "hero", data: { heading: "Tentang Galung", buttonHref: "/id/tentang-galung" } },
      {
        type: "faq",
        data: {
          items: [{ question: "Apa itu Galung?", answer: "Perangkat lunak musik inklusif." }],
        },
      },
    ]);
    expect(result.success).toBe(true);
  });

  it("persists section visibility and omits hidden sections from public rendering", () => {
    const result = validatePageSections([
      { type: "quote", visible: false, data: { quote: "Draft quote", attribution: "Draft" } },
      { type: "quote", visible: true, data: { quote: "Published quote", attribution: "Editor" } },
    ]);
    expect(result.success).toBe(true);
    expect(
      validatePageSections([
        { type: "quote", visible: "false", data: { quote: "Invalid", attribution: "Editor" } },
      ]).success,
    ).toBe(false);
    const markup = renderToStaticMarkup(
      createElement(PageSections, {
        sections: result.success ? result.data : [],
      }),
    );
    expect(markup).not.toContain("Draft quote");
    expect(markup).toContain("Published quote");
  });

  it("rejects unknown section types, malformed data, and unsafe URLs", () => {
    expect(validatePageSections([{ type: "script", data: {} }]).success).toBe(false);
    expect(
      validatePageSections([{ type: "faq", data: { items: [{ question: "Tanpa jawaban" }] } }])
        .success,
    ).toBe(false);
    expect(
      validatePageSections([{ type: "cta", data: { buttonHref: "javascript:alert(1)" } }]).success,
    ).toBe(false);
    expect(
      validatePageSections([
        {
          type: "image-gallery",
          data: { images: [{ src: "javascript:alert(1)", alt: "gambar" }] },
        },
      ]).success,
    ).toBe(false);
    expect(isSafeContentUrl("//attacker.invalid/path")).toBe(false);
  });

  it("accepts internal and HTTP(S) destinations", () => {
    expect(isSafeContentUrl("/en/tentang-galung")).toBe(true);
    expect(isSafeContentUrl("https://galung.id")).toBe(true);
    expect(isSafeContentUrl("javascript:alert(1)")).toBe(false);
  });

  it("renders every supported section and escapes text instead of executing markup", () => {
    const sections = [
      {
        type: "hero",
        data: {
          heading: "Hero",
          body: "<script>alert(1)</script>",
          image: "/hero.jpg",
          imageAlt: "Angklung",
        },
      },
      { type: "rich-text", data: { heading: "Rich text", body: "Paragraf satu\n\nParagraf dua" } },
      {
        type: "image-text",
        data: {
          heading: "Image and text",
          body: "Deskripsi",
          image: "/story.jpg",
          imageAlt: "Pemain angklung",
        },
      },
      {
        type: "image-gallery",
        data: { heading: "Gallery", images: [{ src: "/one.jpg", alt: "Foto satu" }] },
      },
      {
        type: "feature-cards",
        data: { heading: "Features", cards: [{ title: "Belajar", body: "Mudah" }] },
      },
      {
        type: "statistics",
        data: { heading: "Statistics", items: [{ value: "12", label: "Angklung" }] },
      },
      { type: "video-embed", data: { heading: "Video", url: "https://youtu.be/abc123" } },
      { type: "quote", data: { quote: "Kutipan", attribution: "Kontributor" } },
      { type: "cta", data: { heading: "CTA", buttonLabel: "Mulai", buttonHref: "/id/mulai" } },
      { type: "article-listing", data: { heading: "Articles", count: 2 } },
      { type: "faq", data: { heading: "FAQ", items: [{ question: "Apa?", answer: "Ini." }] } },
      {
        type: "team-profile",
        data: {
          heading: "Team",
          members: [
            { name: "Ayu", role: "Kreator", bio: "Profil", image: "/ayu.jpg", imageAlt: "Ayu" },
          ],
        },
      },
    ];
    const markup = renderToStaticMarkup(
      createElement(PageSections, {
        sections,
        articles: [{ title: "Artikel uji", excerpt: "Ringkasan", slug: "artikel-uji" }],
      }),
    );
    for (const heading of [
      "Hero",
      "Rich text",
      "Image and text",
      "Gallery",
      "Features",
      "Statistics",
      "Video",
      "Kutipan",
      "CTA",
      "Articles",
      "FAQ",
      "Team",
    ]) {
      expect(markup).toContain(heading);
    }
    expect(markup).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(markup).not.toContain("<script>");
    expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(markup).toContain("youtube-nocookie.com/embed/abc123");
    expect(markup).toContain("/articles/artikel-uji");
  });

  it("safely omits unknown sections and sections with invalid URLs", () => {
    const markup = renderToStaticMarkup(
      createElement(PageSections, {
        sections: [
          { type: "unsupported", data: { heading: "Jangan render" } },
          {
            type: "cta",
            data: {
              heading: "Jangan render URL berbahaya",
              buttonLabel: "Klik",
              buttonHref: "javascript:alert(1)",
            },
          },
          { type: "quote", data: { quote: "Tetap tampil" } },
        ],
      }),
    );
    expect(markup).toContain("Tetap tampil");
    expect(markup).not.toContain("Jangan render");
    expect(markup).not.toContain("javascript:");
  });
});
