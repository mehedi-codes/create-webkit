import type { RenderContext } from "@webkit/types";
import Handlebars from "handlebars";

import { isBinaryPath } from "./binary.js";

export { Handlebars };

/* oxlint-disable anti-slop/no-unknown-parameters -- Handlebars helper callbacks receive untyped runtime values at the template boundary. */
Handlebars.registerHelper("eq", (a: unknown, b: unknown) => a === b);
Handlebars.registerHelper("ne", (a: unknown, b: unknown) => a !== b);
Handlebars.registerHelper("and", (...args: unknown[]) => args.slice(0, -1).every(Boolean));
Handlebars.registerHelper("or", (...args: unknown[]) => args.slice(0, -1).some(Boolean));
Handlebars.registerHelper("not", (a: unknown) => !a);
Handlebars.registerHelper(
  "includes",
  (arr: unknown, val: unknown) => Array.isArray(arr) && arr.includes(val),
);
Handlebars.registerHelper("json", (value: unknown) => JSON.stringify(value ?? null));
Handlebars.registerHelper("jsonExpr", (value: unknown) => `{${JSON.stringify(value ?? null)}}`);
Handlebars.registerHelper("join", (arr: unknown, sep: unknown) =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Handlebars passes the options object when separator arg is omitted.
  Array.isArray(arr) ? arr.join(typeof sep === "string" ? sep : ",") : "",
);
Handlebars.registerHelper("concat", (...args: unknown[]) =>
  args
    .slice(0, -1)
    .map((v) => String(v ?? ""))
    .join(""),
);
Handlebars.registerHelper("escapeHtml", (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;"),
);
Handlebars.registerHelper("raw", function (this: unknown, options: Handlebars.HelperOptions) {
  return options.fn(this);
});
/* oxlint-enable anti-slop/no-unknown-parameters */

const FILENAME_RENAMES = { _gitignore: ".gitignore", _npmrc: ".npmrc" } as const;

export const transformFilename = (filename: string): string => {
  let name = filename;
  if (name.endsWith(".hbs")) name = name.slice(0, -4);
  const parts = name.split("/");
  const last = parts[parts.length - 1];
  if (last && last in FILENAME_RENAMES) {
    parts[parts.length - 1] = FILENAME_RENAMES[last as keyof typeof FILENAME_RENAMES];
  }
  return parts.join("/");
};

export const isBinaryFile = (filePath: string): boolean =>
  isBinaryPath(filePath.replace(/\.hbs$/, ""));

export const processTemplateString = (template: string, context: RenderContext): string => {
  if (!template.includes("{{")) return template;
  return Handlebars.compile(template, { noEscape: true, strict: false })(context);
};
