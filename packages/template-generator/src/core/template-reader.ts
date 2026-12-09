import fs from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { glob } from "tinyglobby";

import { isBinaryPath } from "./binary.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const getTemplatesRoot = (): string => {
  const candidates = [
    join(__dirname, "../templates"),
    join(__dirname, "../../templates"),
    join(__dirname, "../../../templates"),
  ];
  for (const p of candidates) if (fs.existsSync(p)) return p;
  throw new Error("Templates directory not found. Checked: " + candidates.join(", "));
};

export const getBinaryTemplatesRoot = (): string => {
  const candidates = [
    join(__dirname, "../templates-binary"),
    join(__dirname, "../../templates-binary"),
    join(__dirname, "../../../templates-binary"),
  ];
  for (const p of candidates) if (fs.existsSync(p)) return p;
  return candidates[1] ?? candidates[0];
};

export async function loadTemplates(prefix?: string): Promise<Map<string, string>> {
  const root = getTemplatesRoot();
  const searchDir = prefix ? join(root, prefix) : root;
  if (!fs.existsSync(searchDir)) return new Map();
  const files = await glob("**/*", { cwd: searchDir, dot: true, onlyFiles: true });
  const out = new Map<string, string>();
  for (const file of files) {
    const normalized = file.replace(/\\/g, "/");
    const key = prefix ? prefix + "/" + normalized : normalized;
    const full = join(searchDir, file);
    if (isBinaryPath(full)) out.set(key, "[Binary file]");
    else out.set(key, fs.readFileSync(full, "utf-8"));
  }
  return out;
}
