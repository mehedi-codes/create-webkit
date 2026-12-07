import { describe, expect, test } from "bun:test";
import { renderGitignore, renderRootPackageJson, renderTurboJson } from "../src/root.js";
import { makeContext } from "./helpers.js";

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
