import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envFiles = [resolve(root, ".env"), resolve(root, "packages/database/.env")];

export async function loadLocalEnv(environment = { ...process.env }) {
  for (const envPath of envFiles) {
    try {
      const contents = await readFile(envPath, "utf8");
      for (const line of contents.split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
        if (!match || environment[match[1]] !== undefined) continue;
        const raw = match[2];
        environment[match[1]] =
          (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
            ? raw.slice(1, -1)
            : raw;
      }
    } catch {
      // Deployment environments provide secrets through process.env.
    }
  }
  return environment;
}
