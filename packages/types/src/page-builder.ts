export const SECTION_TYPES = [
  "hero",
  "rich-text",
  "image-text",
  "image-gallery",
  "feature-cards",
  "statistics",
  "video-embed",
  "quote",
  "cta",
  "article-listing",
  "faq",
  "team-profile",
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];
export type PageSection = { type: SectionType; data: Record<string, unknown>; visible?: boolean };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

function validUrl(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validateData(type: SectionType, value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  const allowedFields: Record<SectionType, string[]> = {
    hero: ["eyebrow", "heading", "body", "image", "imageAlt", "buttonLabel", "buttonHref"],
    "rich-text": ["heading", "body"],
    "image-text": [
      "heading",
      "body",
      "image",
      "imageAlt",
      "imagePosition",
      "buttonLabel",
      "buttonHref",
    ],
    "image-gallery": ["heading", "images"],
    "feature-cards": ["heading", "cards"],
    statistics: ["heading", "items"],
    "video-embed": ["heading", "url"],
    quote: ["quote", "attribution"],
    cta: ["heading", "body", "buttonLabel", "buttonHref"],
    "article-listing": ["heading", "count"],
    faq: ["heading", "items"],
    "team-profile": ["heading", "members"],
  };
  if (Object.keys(value).some((key) => !allowedFields[type].includes(key))) return false;
  const text = (...keys: string[]) =>
    keys.every((key) => value[key] === undefined || typeof value[key] === "string");
  const url = (...keys: string[]) =>
    keys.every(
      (key) =>
        value[key] === undefined ||
        (typeof value[key] === "string" && (!value[key] || validUrl(value[key] as string))),
    );
  const list = (
    key: string,
    fields: string[],
    urlFields: string[] = [],
    optionalTextFields: string[] = [],
  ) =>
    value[key] === undefined ||
    (Array.isArray(value[key]) &&
      value[key].length <= 40 &&
      value[key].every(
        (item) =>
          isRecord(item) &&
          Object.keys(item).every(
            (field) =>
              fields.includes(field) ||
              urlFields.includes(field) ||
              optionalTextFields.includes(field),
          ) &&
          fields.every((field) => typeof item[field] === "string") &&
          urlFields.every(
            (field) =>
              item[field] === undefined ||
              (typeof item[field] === "string" &&
                (!item[field] || validUrl(item[field] as string))),
          ) &&
          optionalTextFields.every(
            (field) => item[field] === undefined || typeof item[field] === "string",
          ),
      ));

  switch (type) {
    case "hero":
      return (
        text("heading", "eyebrow", "body", "image", "imageAlt", "buttonLabel", "buttonHref") &&
        url("image", "buttonHref")
      );
    case "rich-text":
      return text("heading", "body");
    case "image-text":
      return (
        text(
          "heading",
          "body",
          "image",
          "imageAlt",
          "imagePosition",
          "buttonLabel",
          "buttonHref",
        ) &&
        url("image", "buttonHref") &&
        (value.imagePosition === undefined ||
          value.imagePosition === "left" ||
          value.imagePosition === "right")
      );
    case "image-gallery":
      return text("heading") && list("images", ["src", "alt"], ["src"]);
    case "feature-cards":
      return text("heading") && list("cards", ["title", "body"]);
    case "statistics":
      return text("heading") && list("items", ["value", "label"]);
    case "video-embed":
      return text("heading", "url") && url("url");
    case "quote":
      return text("quote", "attribution");
    case "cta":
      return text("heading", "body", "buttonLabel", "buttonHref") && url("buttonHref");
    case "article-listing":
      return (
        text("heading") &&
        (value.count === undefined ||
          (Number.isInteger(value.count) &&
            (value.count as number) >= 1 &&
            (value.count as number) <= 24))
      );
    case "faq":
      return text("heading") && list("items", ["question", "answer"]);
    case "team-profile":
      return text("heading") && list("members", ["name", "role", "bio"], ["image"], ["imageAlt"]);
  }
}

export function validatePageSections(
  input: unknown,
): { success: true; data: PageSection[] } | { success: false; error: string } {
  if (!Array.isArray(input) || input.length > 40)
    return { success: false, error: "Sections harus berupa daftar dengan maksimal 40 item." };
  const data: PageSection[] = [];
  for (const [index, section] of input.entries()) {
    if (
      !isRecord(section) ||
      typeof section.type !== "string" ||
      !SECTION_TYPES.includes(section.type as SectionType)
    ) {
      return { success: false, error: `Jenis section pada urutan ${index + 1} tidak dikenal.` };
    }
    if (
      (section.visible !== undefined && typeof section.visible !== "boolean") ||
      !validateData(section.type as SectionType, section.data)
    ) {
      return {
        success: false,
        error: `Konfigurasi section ${section.type} pada urutan ${index + 1} tidak valid.`,
      };
    }
    data.push({
      type: section.type as SectionType,
      data: section.data,
      ...(section.visible === undefined ? {} : { visible: section.visible }),
    });
  }
  return { success: true, data };
}

export function isSafeContentUrl(value: string) {
  return validUrl(value);
}
