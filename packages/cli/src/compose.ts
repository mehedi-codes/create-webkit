import { glob } from "tinyglobby";
import { matchesRule } from "./manifest.js";
import type { Manifest, RenderContext } from "./types.js";

export const NEVER_COPY = new Set([
  "kit.manifest.json",
  "AGENTS.md",
  "README.md",
  "opencode.json",
  "render.yaml",
  "netlify.toml",
  "DEPLOY.md",
  "bun.lock",
  ".gitignore",
  ".env.example",
  ".env",
  ".env.development",
  ".env.local",
]);

export const NEVER_COPY_GLOBS = [
  "node_modules/**",
  ".git/**",
  "dist/**",
  ".astro/**",
  ".output/**",
  "generated/**",
  "render/**",
  "*.tsbuildinfo",
];

export async function expandRulePaths(kitDir: string, manifest: Manifest) {
  const found = new Set<string>();
  for (const rule of manifest.files) {
    const matches = await glob(rule.path, {
      cwd: kitDir,
      dot: false,
      onlyFiles: true,
      ignore: NEVER_COPY_GLOBS,
    });
    for (const match of matches) {
      if (!NEVER_COPY.has(match)) found.add(match);
    }
  }
  return [...found];
}

export type SelectedFile = { src: string; dest: string };

export async function selectFiles(
  kitDir: string,
  manifest: Manifest,
  values: Record<string, string | boolean>,
): Promise<SelectedFile[]> {
  const selected = new Map<string, string>(); // dest -> src
  for (const rule of manifest.files) {
    if (!matchesRule(rule, values)) continue;
    const matches = await glob(rule.path, {
      cwd: kitDir,
      dot: false,
      onlyFiles: true,
      ignore: NEVER_COPY_GLOBS,
    });
    for (const match of matches) {
      if (NEVER_COPY.has(match)) continue;
      selected.set(rule.output ?? match, match);
    }
  }
  // Renders always win and are always included.
  for (const dest of Object.keys(manifest.render ?? {})) {
    selected.set(dest, "");
  }
  return [...selected].map(([dest, src]) => ({ dest, src }));
}

export const conditionValues = (ctx: RenderContext) => ({
  auth: ctx.auth,
  db: ctx.db,
  server: ctx.server,
  runtime: ctx.runtime,
  layout: ctx.layout,
  monorepoTool: ctx.monorepoTool,
});
