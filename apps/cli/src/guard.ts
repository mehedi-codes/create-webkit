import { readFile } from "node:fs/promises";
import { join } from "node:path";

import type { GuardResult } from "@webkit/types";
import { glob } from "tinyglobby";

const IGNORE = [
  "**/node_modules/**",
  "**/.git/**",
  "**/bun.lock",
  "**/bun.lockb",
  "**/dist/**",
  "**/.astro/**",
  "**/.output/**",
  "**/generated/**",
  "**/.emails/**",
];

const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf)$/i;

const ALLOWED_LOCAL = /https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/[^\s"')]*)?/g;
const SVG_NAMESPACE = /http:\/\/www\.w3\.org\/2000\/svg/g;
const REMOTE = /https?:\/\//;

const FORBIDDEN = [
  "@neondatabase/serverless",
  "nodemailer",
  "@scalar/hono-api-reference",
  "@fontsource",
  "fonts.googleapis",
  "fonts.gstatic",
  "cdn.jsdelivr",
  "unpkg.com",
  "esm.sh",
  "telemetry.astro.build",
  "posthog.com",
  "sentry.io",
  "segment.io",
  "google-analytics.com",
  "bunx github",
];

const FORBIDDEN_PACKAGES = [
  "@neondatabase/serverless",
  "nodemailer",
  "@scalar/hono-api-reference",
  "@fontsource",
];

const isForbiddenPackage = (key: string) =>
  FORBIDDEN_PACKAGES.some(
    (name) =>
      key === name ||
      key.startsWith(`${name}/`) ||
      (name === "@fontsource" && key.startsWith("@fontsource")),
  );

const checkPackageJson = async (dir: string, file: string, violations: string[]) => {
  if (!file.endsWith("package.json")) return;
  try {
    const pkg = JSON.parse(await readFile(join(dir, file), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    for (const kind of ["dependencies", "devDependencies"] as const) {
      for (const key of Object.keys(pkg[kind] ?? {})) {
        if (isForbiddenPackage(key)) {
          violations.push(`${file}: dependency ${key}`);
        }
      }
    }
  } catch {
    // A malformed package.json is not this guard's job.
  }
};

export async function scanProject(dir: string): Promise<GuardResult> {
  const violations: string[] = [];
  const seen = new Set<string>();
  const add = (violation: string) => {
    if (!seen.has(violation)) {
      seen.add(violation);
      violations.push(violation);
    }
  };

  const files = await glob("**/*", {
    cwd: dir,
    onlyFiles: true,
    dot: true,
    ignore: IGNORE,
  });

  for (const file of files) {
    if (BINARY.test(file)) continue;

    const text = await readFile(join(dir, file), "utf8");
    const scanned = text.replace(ALLOWED_LOCAL, "").replace(SVG_NAMESPACE, "");

    if (REMOTE.test(scanned)) {
      const match = scanned.match(/https?:\/\/[^\s"')]+/);
      add(`${file}: ${match?.[0] ?? "remote URL"}`);
    }

    for (const needle of FORBIDDEN) {
      if (text.includes(needle)) add(`${file}: ${needle}`);
    }

    await checkPackageJson(dir, file, violations);
  }

  return { ok: violations.length === 0, violations };
}
