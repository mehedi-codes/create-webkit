import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { loadTemplates } from "../src/core/template-reader.js";

const out = join(import.meta.dir, "..", "src", "templates.generated.ts");
const templates = await loadTemplates();
const entries = [...templates.entries()].sort(([a], [b]) => a.localeCompare(b));

const content =
  "export const EMBEDDED_TEMPLATES: Map<string, string> = new Map([\n" +
  entries.map(([k, v]) => `  [${JSON.stringify(k)}, ${JSON.stringify(v)}],`).join("\n") +
  "\n]);\n" +
  `export const TEMPLATE_COUNT = ${entries.length};\n`;

writeFileSync(out, content);
console.log(`generated ${entries.length} templates`);
