import type { PackageJson } from "@webkit/types";

export const basePackageManifests = {
  astro: {
    name: "astro-kit",
    version: "0.0.0",
    private: true,
    type: "module",
    scripts: {
      dev: "cross-env ASTRO_TELEMETRY_DISABLED=1 astro dev",
      build: "cross-env ASTRO_TELEMETRY_DISABLED=1 astro build",
      check: "cross-env ASTRO_TELEMETRY_DISABLED=1 astro check",
      preview: "cross-env ASTRO_TELEMETRY_DISABLED=1 astro preview",
    },
    dependencies: {
      astro: "^7.4.14",
    },
    devDependencies: {
      "@astrojs/check": "^0.9.12",
      "cross-env": "^10.1.0",
      typescript: "6",
    },
  },
  "tanstack-router": {
    name: "private-web-kit",
    version: "0.0.0",
    private: true,
    type: "module",
    scripts: {
      dev: "vite",
      build: "vite build",
      typecheck: "tsc -b",
      lint: "oxlint",
      fmt: "oxfmt",
      "fmt:check": "oxfmt --check",
      preview: "vite preview",
    },
    dependencies: {
      "@tailwindcss/vite": "^4.3.3",
      "@tanstack/react-router": "^1.170.18",
      "@tanstack/router-plugin": "^1.168.23",
      react: "^19.2.7",
      "react-dom": "^19.2.7",
      tailwindcss: "^4.3.3",
    },
    devDependencies: {
      "@rolldown/plugin-babel": "^0.2.3",
      "@types/node": "^24.13.2",
      "@types/react": "^19.2.17",
      "@types/react-dom": "^19.2.3",
      "@vitejs/plugin-react": "^6.0.3",
      "babel-plugin-react-compiler": "^1.0.0",
      oxfmt: "^0.63.0",
      oxlint: "^1.71.0",
      typescript: "^7.0.2",
      vite: "^8.1.1",
    },
  },
  hono: {
    name: "ts-api-kit",
    version: "1.0.0",
    description:
      "Production-grade Hono backend boilerplate with authentication, database, email, and OpenAPI docs pre-wired.",
    type: "module",
    engines: { node: "20.x" },
    scripts: {
      dev: "bun run --watch --env-file=.env.development src/index.ts",
      build: "tsc && tsc-alias",
      start: "node dist/index.js",
      "email:dev": "email dev --dir src/emails --port 3333",
      "email:build": "email build --dir src/emails",
      "email:export": "email export --outDir emails-out --pretty --plainText --dir src/emails",
      format: "bun biome format --write .",
      lint: "bun biome lint .",
      "type-check": "tsc --noEmit",
      fix: "bun biome check --write .",
      "db:push": "bun --env-file=.env.development drizzle-kit push",
      "db:generate": "bun --env-file=.env.development drizzle-kit generate",
      "db:seed": "bun --env-file=.env.development src/utils/seed-db.ts",
      "db:studio": "bun --env-file=.env.development drizzle-kit studio",
      "db:auth":
        "bun --env-file=.env.development better-auth generate -y --output src/modules/auth/auth.schema.ts --config src/config/auth.ts",
    },
    dependencies: {
      "@hono/node-server": "^2.0.12",
      "@hono/zod-openapi": "^1.5.1",
      "@hono/zod-validator": "^0.9.0",
      "@node-rs/argon2": "^2.0.2",
      "better-auth": "^1.6.25",
      "drizzle-orm": "^1.0.0-rc.4",
      "drizzle-seed": "^0.3.1",
      "drizzle-zod": "^0.8.3",
      hono: "^4.12.32",
      "hono-pino": "^0.10.3",
      pg: "^8.23.1",
      pino: "^10.3.1",
      "pino-pretty": "^13.1.3",
      react: "^19.2.8",
      "react-dom": "^19.2.8",
      "react-email": "^6.9.1",
      zod: "^4.4.3",
    },
    devDependencies: {
      "@better-auth/cli": "^1.4.21",
      "@biomejs/biome": "2.5.5",
      "@react-email/ui": "^6.9.1",
      "@types/node": "^26.1.2",
      "@types/pg": "^8.23.1",
      "@types/react": "^19.2.17",
      "@types/react-dom": "^19.2.3",
      "drizzle-kit": "^1.0.0-rc.4",
      "tsc-alias": "^1.9.1",
      typescript: "^7.0.2",
    },
  },
} satisfies Record<string, PackageJson>;

const strippedKeys = new Set([
  "description",
  "repository",
  "homepage",
  "bugs",
  "funding",
  "packageManager",
]);

export const basePackageJson = (base: PackageJson, pkgName: string): PackageJson => {
  const entries = Object.entries(structuredClone(base)).filter(([key]) => !strippedKeys.has(key));
  const pkg = Object.fromEntries(entries) as PackageJson;
  pkg.name = pkgName;
  pkg.version = "0.0.0";
  pkg.private = true;
  return pkg;
};

export const pickDependencies = (
  pkg: PackageJson,
  keys: string[],
  kind: "dependencies" | "devDependencies",
) => {
  const source = pkg[kind] ?? {};
  const result: Record<string, string> = {};
  for (const key of keys) {
    const version = source[key];
    if (version) result[key] = version;
  }
  return result;
};

export const pickScripts = (pkg: PackageJson, keys: string[]) => {
  const source = pkg.scripts ?? {};
  const result: Record<string, string> = {};
  for (const key of keys) {
    const script = source[key];
    if (script) result[key] = script;
  }
  return result;
};

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- JSON serializer accepts any serializable value.
export const stableJson = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;
