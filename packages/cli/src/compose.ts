import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { glob } from "tinyglobby";
import { matchesRule } from "./manifest.js";
import { loadManifest } from "./manifest.js";
import { renderHelpers } from "./render/package-json.js";
import { renderAgents, renderReadme } from "./render/readme.js";
import { renderGitignore, renderRootPackageJson, renderTurboJson } from "./root.js";
import type { Manifest, PackageJson, PlannedFile, RenderContext, RenderInput } from "./types.js";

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

const KIT_BY_APP = {
  astro: "astro",
  "tanstack-router": "tanstack-router",
  hono: "hono",
} as const;

const toPosix = (value: string) => value.replaceAll("\\", "/");

export async function planProject(
  packagesDir: string,
  ctx: RenderContext,
): Promise<PlannedFile[]> {
  const planned = new Map<string, PlannedFile>();
  const add = (file: PlannedFile) => planned.set(file.path, file);

  add({ path: ".gitignore", content: renderGitignore() });
  add({ path: "README.md", content: renderReadme(ctx) });
  add({ path: "AGENTS.md", content: renderAgents(ctx) });

  if (ctx.layout === "monorepo") {
    const rootPkg = renderRootPackageJson(ctx);
    if (rootPkg) add({ path: "package.json", content: `${JSON.stringify(rootPkg, null, 2)}\n` });
    if (ctx.monorepoTool === "turborepo") {
      add({ path: "turbo.json", content: renderTurboJson() });
    }
  }

  for (const app of ctx.apps) {
    const kit = KIT_BY_APP[app.id];
    const kitDir = join(packagesDir, kit);
    const manifest = await loadManifest(packagesDir, kit);
    const pkg = JSON.parse(
      await readFile(join(kitDir, "package.json"), "utf8"),
    ) as PackageJson;
    const selected = await selectFiles(kitDir, manifest, conditionValues(ctx));

    for (const file of selected) {
      const dest = toPosix(join(app.dir, file.dest));
      const renderPath = manifest.render?.[file.dest];

      if (renderPath) {
        const mod = (await import(pathToFileURL(join(kitDir, renderPath)).href)) as {
          default: (input: RenderInput) => string | null | Promise<string | null>;
        };
        const content = await mod.default({ ctx, app, pkg, helpers: renderHelpers });
        if (content === null) continue;
        add({ path: dest, content });
      } else {
        add({ path: dest, source: join(kitDir, file.src) });
      }
    }
  }

  return [...planned.values()].sort((a, b) => a.path.localeCompare(b.path));
}
