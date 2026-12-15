import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../..");

describe("platform safeguards", () => {
  it("keeps all committed migrations present", () => {
    for (const name of [
      "0001_init",
      "0002_auth_rbac_audit",
      "0003_media",
      "0004_login_attempts",
      "0005_content_platform",
      "0006_media_storage",
      "0007_page_builder_navigation",
      "0008_editorial_media_library",
      "0009_related_posts_join_table",
      "0010_private_media_nullable_url",
      "0011_product_portfolio_download_contact",
      "0011_product_portfolio_download_contact",
    ]) {
      expect(
        existsSync(resolve(root, "packages/database/prisma/migrations", name, "migration.sql")),
      ).toBe(true);
    }
  });

  it("adds real product, portfolio, download, and contact persistence", () => {
    const migration = readFileSync(
      resolve(
        root,
        "packages/database/prisma/migrations/0011_product_portfolio_download_contact/migration.sql",
      ),
      "utf8",
    );
    for (const model of [
      "Product",
      "ProductTranslation",
      "DownloadRelease",
      "PortfolioProject",
      "PortfolioTranslation",
      "PortfolioImage",
      "ContactSubmission",
    ]) {
      expect(migration).toContain(`CREATE TABLE "${model}"`);
    }
    expect(migration).toContain("'contact.manage'");
  });

  it("does not commit a real database URL in examples", () => {
    for (const file of [".env.example", "packages/database/.env.example"]) {
      const content = readFileSync(resolve(root, file), "utf8");
      const match = content.match(/postgres(?:ql)?:\/\/[^/\s]+:([^@\s]+)@/);
      if (match)
        expect(["PASSWORD", "password", "CHANGE_ME", "YOUR_PASSWORD"].includes(match[1])).toBe(
          true,
        );
      expect(content).not.toMatch(/ADMIN_PASSWORD\s*=\s*["'](?!CHANGE_THIS)/);
    }
  });
});
