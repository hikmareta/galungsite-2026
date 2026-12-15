import sanitizeHtml from "sanitize-html";

const allowedTags = [
  ...sanitizeHtml.defaults.allowedTags,
  "img",
  "figure",
  "figcaption",
  "h1",
  "h2",
  "h3",
];

export function sanitizeArticleHtml(value: unknown) {
  if (typeof value !== "string") return "";
  return sanitizeHtml(value, {
    allowedTags,
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      "*": ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
    },
  });
}

export function readArticleHtml(body: unknown) {
  if (typeof body === "string") return sanitizeArticleHtml(body);
  if (body && typeof body === "object" && "html" in body) {
    return sanitizeArticleHtml((body as { html?: unknown }).html);
  }
  return "";
}
