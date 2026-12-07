import type { RenderInput, Renderer } from "../../cli/src/types.js";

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

const devScript = (input: RenderInput) =>
  input.ctx.runtime === "node"
    ? "node --watch --env-file=.env.development --import tsx src/index.ts"
    : "bun run --watch --env-file=.env.development src/index.ts";

const renderer: Renderer = (input) => {
  const pkg = input.helpers.basePackageJson(input);
  const { ctx } = input;
  const withAuth = ctx.auth === "better-auth";
  const withDb = ctx.db === "postgres";

  const dependencies = input.helpers.pickDeps(input.pkg, ALWAYS_DEPENDENCIES, "dependencies");
  const devDependencies = input.helpers.pickDeps(
    input.pkg,
    ALWAYS_DEV_DEPENDENCIES,
    "devDependencies",
  );

  if (withAuth) {
    Object.assign(dependencies, input.helpers.pickDeps(input.pkg, AUTH_DEPENDENCIES, "dependencies"));
    Object.assign(
      devDependencies,
      input.helpers.pickDeps(input.pkg, AUTH_DEV_DEPENDENCIES, "devDependencies"),
    );
  }

  if (withDb) {
    Object.assign(dependencies, input.helpers.pickDeps(input.pkg, DB_DEPENDENCIES, "dependencies"));
    Object.assign(
      devDependencies,
      input.helpers.pickDeps(input.pkg, DB_DEV_DEPENDENCIES, "devDependencies"),
    );
  }

  if (ctx.runtime === "node") {
    devDependencies.tsx = TSX_VERSION;
  }

  const scriptKeys = [...ALWAYS_SCRIPTS];
  if (withDb) scriptKeys.push(...DB_SCRIPTS);
  if (withAuth) scriptKeys.push(...AUTH_SCRIPTS);
  const scripts = input.helpers.pickScripts(input.pkg, scriptKeys);
  scripts.dev = devScript(input);
  scripts.build = "tsc && tsc-alias";
  scripts.start = "node dist/index.js";

  pkg.dependencies = dependencies;
  pkg.devDependencies = devDependencies;
  pkg.scripts = scripts;

  return input.helpers.stableJson(pkg);
};

export default renderer;
