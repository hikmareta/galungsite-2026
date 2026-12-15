export function reportContentDatabaseUnavailable(area: string) {
  console.error(`[Galung web] PostgreSQL content lookup failed for ${area}.`);
}

export { getPublishedArticles } from "./public-content";
