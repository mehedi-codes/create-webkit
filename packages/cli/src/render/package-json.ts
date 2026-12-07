import type { PackageJson, RenderHelpers, RenderInput } from "../types.js";

export const basePackageJson = (input: RenderInput): PackageJson => {
  const pkg = structuredClone(input.pkg);
  pkg.name = input.app.pkgName;
  pkg.version = "0.0.0";
  pkg.private = true;
  delete pkg.description;
  delete pkg.repository;
  delete pkg.homepage;
  delete pkg.bugs;
  delete pkg.funding;
  delete pkg.packageManager;
  return pkg;
};

export const pickDeps = (
  pkg: PackageJson,
  keys: string[],
  kind: "dependencies" | "devDependencies",
) => {
  const source = pkg[kind] ?? {};
  const result: Record<string, string> = {};
  for (const key of keys) if (source[key]) result[key] = source[key];
  return result;
};

export const pickScripts = (pkg: PackageJson, keys: string[]) => {
  const source = pkg.scripts ?? {};
  const result: Record<string, string> = {};
  for (const key of keys) if (source[key]) result[key] = source[key];
  return result;
};

export const stableJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const renderHelpers: RenderHelpers = {
  basePackageJson,
  pickDeps,
  pickScripts,
  stableJson,
  escapeHtml,
};
