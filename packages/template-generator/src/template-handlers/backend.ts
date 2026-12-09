import type { PackageJson, RenderContext } from "@webkit/types";

import type { VirtualFileSystem } from "../core/virtual-fs.js";
import type { TemplateData } from "../types.js";
import {
  basePackageJson,
  basePackageManifests,
  pickDependencies,
  pickScripts,
  stableJson,
} from "./base-manifests.js";
import { processTemplatesFromPrefix, writeText } from "./utils.js";

const ALWAYS_DEPENDENCIES = [
  "@hono/node-server",
  "@hono/zod-openapi",
  "@hono/zod-validator",
  "hono",
  "hono-pino",
  "pino",
  "pino-pretty",
  "zod",
];

const ALWAYS_DEV_DEPENDENCIES = ["@biomejs/biome", "@types/node", "tsc-alias", "typescript"];

const AUTH_DEPENDENCIES = ["better-auth", "@node-rs/argon2", "react", "react-dom", "react-email"];

const AUTH_DEV_DEPENDENCIES = [
  "@react-email/ui",
  "@types/react",
  "@types/react-dom",
  "@better-auth/cli",
];

const DB_DEPENDENCIES = ["drizzle-orm", "drizzle-zod", "drizzle-seed", "pg"];

const DB_DEV_DEPENDENCIES = ["drizzle-kit", "@types/pg"];

const ALWAYS_SCRIPTS = ["dev", "build", "start", "format", "lint", "type-check", "fix"];

const DB_SCRIPTS = ["db:push", "db:generate", "db:studio"];

const AUTH_SCRIPTS = ["db:auth", "db:seed", "email:dev", "email:build", "email:export"];

const TSX_VERSION = "^4.20.0";

const appDest = (ctx: RenderContext) => {
  const app = ctx.apps.find((entry) => entry.id === "hono");
  return app?.dir === "." ? "" : (app?.dir ?? "");
};

const devScript = (ctx: RenderContext) =>
  ctx.runtime === "node"
    ? "node --watch --env-file=.env.development --import tsx src/index.ts"
    : "bun run --watch --env-file=.env.development src/index.ts";

const renderHonoPackageJson = (ctx: RenderContext): string => {
  const app = ctx.apps.find((entry) => entry.id === "hono");
  const base = basePackageManifests.hono;
  const pkg = basePackageJson(base, app?.pkgName ?? ctx.slug);
  const withAuth = ctx.auth === "better-auth";
  const withDb = ctx.db === "postgres";

  const dependencies = pickDependencies(base, ALWAYS_DEPENDENCIES, "dependencies");
  const devDependencies = pickDependencies(base, ALWAYS_DEV_DEPENDENCIES, "devDependencies");

  if (withAuth) {
    Object.assign(dependencies, pickDependencies(base, AUTH_DEPENDENCIES, "dependencies"));
    Object.assign(
      devDependencies,
      pickDependencies(base, AUTH_DEV_DEPENDENCIES, "devDependencies"),
    );
  }

  if (withDb) {
    Object.assign(dependencies, pickDependencies(base, DB_DEPENDENCIES, "dependencies"));
    Object.assign(devDependencies, pickDependencies(base, DB_DEV_DEPENDENCIES, "devDependencies"));
  }

  if (ctx.runtime === "node") devDependencies.tsx = TSX_VERSION;

  const scriptKeys = [...ALWAYS_SCRIPTS];
  if (withDb) scriptKeys.push(...DB_SCRIPTS);
  if (withAuth) scriptKeys.push(...AUTH_SCRIPTS);
  const scripts = pickScripts(base, scriptKeys);
  scripts.dev = devScript(ctx);
  scripts.build = "tsc && tsc-alias";
  scripts.start = "node dist/index.js";

  pkg.dependencies = dependencies;
  pkg.devDependencies = devDependencies;
  pkg.scripts = scripts as PackageJson["scripts"];

  return stableJson(pkg);
};

export const processBackendTemplates = async (
  vfs: VirtualFileSystem,
  templates: TemplateData,
  config: RenderContext,
): Promise<void> => {
  if (config.server !== "hono") return;
  const dest = appDest(config);

  processTemplatesFromPrefix(vfs, templates, "backend/hono/base", dest, config);
  if (config.db === "postgres") {
    processTemplatesFromPrefix(vfs, templates, "backend/hono/db", dest, config);
  }
  if (config.auth === "better-auth") {
    processTemplatesFromPrefix(vfs, templates, "backend/hono/auth", dest, config);
  } else {
    processTemplatesFromPrefix(vfs, templates, "backend/hono/noauth", dest, config);
  }

  writeText(vfs, dest ? `${dest}/package.json` : "package.json", renderHonoPackageJson(config));
};
