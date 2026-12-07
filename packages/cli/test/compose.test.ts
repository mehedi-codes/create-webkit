import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { planProject } from "../src/compose.js";
import { renderGitignore, renderRootPackageJson, renderTurboJson } from "../src/root.js";
import { makeContext } from "./helpers.js";
import type { Draft } from "../src/resolve.js";

const packagesDir = resolve(import.meta.dir, "..", "..");

const plan = async (draft: Draft) => planProject(packagesDir, makeContext(draft));
const paths = (files: { path: string }[]) => files.map((file) => file.path);
const content = (files: { path: string; content?: string }[], path: string) =>
  files.find((file) => file.path === path)?.content;

describe("renderRootPackageJson", () => {
  test("returns null for a single app", () => {
    const ctx = makeContext({ clients: ["astro"], server: "none" });
    expect(renderRootPackageJson(ctx)).toBeNull();
  });

  test("renders a workspace root for a monorepo", () => {
    const ctx = makeContext({ clients: ["astro"], server: "hono", monorepoTool: "none" });
    const pkg = renderRootPackageJson(ctx);
    expect(pkg?.name).toBe("my-app");
    expect(pkg?.private).toBe(true);
    expect(pkg?.type).toBe("module");
    expect(pkg?.workspaces).toEqual(["apps/*"]);
    expect(pkg?.scripts?.dev).toBe("bun run --filter '*' dev");
    expect(pkg?.scripts?.build).toBe("bun run --filter '*' build");
    expect(pkg?.devDependencies).toBeUndefined();
  });

  test("uses turborepo with telemetry disabled", () => {
    const ctx = makeContext({
      clients: ["astro"],
      server: "hono",
      monorepoTool: "turborepo",
    });
    const pkg = renderRootPackageJson(ctx);
    expect(pkg?.scripts?.dev).toBe("cross-env TURBO_TELEMETRY_DISABLED=1 turbo run dev");
    expect(pkg?.scripts?.build).toBe("cross-env TURBO_TELEMETRY_DISABLED=1 turbo run build");
    expect(pkg?.devDependencies?.turbo).toBeDefined();
    expect(pkg?.devDependencies?.["cross-env"]).toBeDefined();
  });

  test("uses vite-plus with recursive runs", () => {
    const ctx = makeContext({
      clients: ["astro"],
      server: "hono",
      monorepoTool: "vite-plus",
    });
    const pkg = renderRootPackageJson(ctx);
    expect(pkg?.scripts?.dev).toBe("vp run -r dev");
    expect(pkg?.scripts?.build).toBe("vp run -r build");
    expect(pkg?.devDependencies?.["vite-plus"]).toBeDefined();
  });

  test("never emits a schema or remote URL", () => {
    for (const tool of ["none", "turborepo", "vite-plus"] as const) {
      const ctx = makeContext({ clients: ["astro"], server: "hono", monorepoTool: tool });
      const json = JSON.stringify(renderRootPackageJson(ctx));
      expect(json).not.toContain("$schema");
      expect(json).not.toContain("https://");
    }
  });
});

describe("renderGitignore", () => {
  test("covers the generated artifacts", () => {
    const ignore = renderGitignore();
    for (const line of [
      "node_modules/",
      "dist/",
      ".astro/",
      ".output/",
      "generated/",
      "*.tsbuildinfo",
      ".env",
      ".env.*",
      "!.env.example",
      ".emails/",
      ".DS_Store",
    ]) {
      expect(ignore).toContain(line);
    }
  });
});

describe("renderTurboJson", () => {
  test("has no schema and defines build/dev tasks", () => {
    const raw = renderTurboJson();
    expect(raw).not.toContain("$schema");
    const json = JSON.parse(raw);
    expect(json.tasks.build.dependsOn).toEqual(["^build"]);
    expect(json.tasks.dev.persistent).toBe(true);
    expect(json.tasks.dev.cache).toBe(false);
  });
});

describe("planProject", () => {
  test("site renders a single astro app at the root", async () => {
    const files = await plan({ clients: ["astro"], server: "none" });
    const list = paths(files);
    expect(list).toContain("astro.config.mjs");
    expect(list).toContain("src/pages/index.astro");
    expect(list).toContain("package.json");
    expect(list.some((path) => path.startsWith("apps/"))).toBe(false);
  });

  test("app renders a single tanstack app at the root", async () => {
    const list = paths(await plan({ clients: ["tanstack-router"], server: "none" }));
    expect(list).toContain("vite.config.ts");
    expect(list).toContain("src/app.tsx");
    expect(list).toContain("index.html");
  });

  test("api renders the full hono app", async () => {
    const list = paths(
      await plan({ clients: [], server: "hono", db: "postgres", auth: "better-auth" }),
    );
    expect(list).toContain("src/index.ts");
    expect(list).toContain("src/config/auth.ts");
    expect(list).toContain("src/config/db.ts");
    expect(list).toContain("drizzle.config.ts");
    expect(list).toContain("src/emails/layout.tsx");
    expect(list).toContain(".env.example");
  });

  test("fullstack nests apps and adds a root package.json", async () => {
    const files = await plan({
      clients: ["tanstack-router"],
      server: "hono",
      db: "postgres",
      auth: "better-auth",
    });
    const list = paths(files);
    expect(list).toContain("package.json");
    expect(list).toContain("apps/private/package.json");
    expect(list).toContain("apps/api/package.json");
    expect(list).not.toContain("turbo.json");
    const root = JSON.parse(content(files, "package.json") as string);
    expect(root.workspaces).toEqual(["apps/*"]);
  });

  test("hybrid includes both clients and the api", async () => {
    const list = paths(
      await plan({
        clients: ["astro", "tanstack-router"],
        server: "hono",
        db: "postgres",
        auth: "better-auth",
      }),
    );
    expect(list).toContain("apps/public/astro.config.mjs");
    expect(list).toContain("apps/private/vite.config.ts");
    expect(list).toContain("apps/api/src/index.ts");
  });

  test("turborepo adds a turbo config", async () => {
    const list = paths(
      await plan({ clients: ["astro"], server: "hono", monorepoTool: "turborepo" }),
    );
    expect(list).toContain("turbo.json");
  });

  test("auth none excludes every auth file", async () => {
    const list = paths(await plan({ clients: [], server: "hono", db: "postgres", auth: "none" }));
    for (const path of [
      "src/config/auth.ts",
      "src/middlewares/verify-auth.ts",
      "src/utils/better-auth/email.ts",
      "src/utils/mailer.ts",
      "src/emails/layout.tsx",
      "src/modules/auth/auth.schema.ts",
      "src/modules/example/example.service.ts",
    ]) {
      expect(list).not.toContain(path);
    }
    expect(list).toContain("src/modules/example/example.api.ts");
  });

  test("db none excludes every db file", async () => {
    const list = paths(await plan({ clients: [], server: "hono", db: "none", auth: "none" }));
    for (const path of [
      "src/config/db.ts",
      "src/middlewares/set-db.ts",
      "drizzle.config.ts",
      "src/utils/seed-db.ts",
    ]) {
      expect(list).not.toContain(path);
    }
  });

  test("auth and db together include every file", async () => {
    const list = paths(
      await plan({ clients: [], server: "hono", db: "postgres", auth: "better-auth" }),
    );
    for (const path of [
      "src/config/auth.ts",
      "src/config/db.ts",
      "src/middlewares/verify-auth.ts",
      "src/middlewares/set-db.ts",
      "src/utils/better-auth/email.ts",
      "src/emails/layout.tsx",
      "drizzle.config.ts",
    ]) {
      expect(list).toContain(path);
    }
  });

  test("no kit meta files leak into a plan", async () => {
    const files = await plan({
      clients: ["astro", "tanstack-router"],
      server: "hono",
      db: "postgres",
      auth: "better-auth",
    });
    const list = paths(files);
    expect(list.filter((path) => path === "README.md")).toHaveLength(1);
    expect(list.filter((path) => path === "AGENTS.md")).toHaveLength(1);
    expect(list.filter((path) => path === ".gitignore")).toHaveLength(1);
    for (const path of list) {
      expect(path.endsWith("/README.md")).toBe(false);
      expect(path.endsWith("/AGENTS.md")).toBe(false);
      expect(path.endsWith("opencode.json")).toBe(false);
      expect(path.endsWith("render.yaml")).toBe(false);
      expect(path.endsWith("netlify.toml")).toBe(false);
      expect(path.endsWith("bun.lock")).toBe(false);
      expect(path.endsWith("src/utils/transporter.ts")).toBe(false);
      expect(path.endsWith("kit.manifest.json")).toBe(false);
    }
  });

  test("rendered files win over copied files", async () => {
    const files = await plan({ clients: ["tanstack-router"], server: "none" });
    const appName = content(files, "src/config/app.ts");
    expect(appName).toBe('export const APP_NAME = "my-app";\n');
    const pkg = JSON.parse(content(files, "package.json") as string);
    expect(pkg.name).toBe("my-app");
    expect(pkg.dependencies).toBeDefined();
  });
});
