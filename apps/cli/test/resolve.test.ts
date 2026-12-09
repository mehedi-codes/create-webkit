import { describe, expect, test } from "bun:test";

import { applyPreset, buildContext, finalize } from "../src/resolve.js";

const base = { name: "my-app" };

describe("finalize", () => {
  test("rejects an empty selection", () => {
    expect(() => finalize({ ...base, clients: [], server: "none" })).toThrow(
      "Pick at least one client or a server.",
    );
  });

  test("single astro client has no db or auth", () => {
    const { selection } = finalize({ ...base, clients: ["astro"], server: "none" });
    expect(selection.layout).toBe("single");
    expect(selection.db).toBe("none");
    expect(selection.auth).toBe("none");
  });

  test("server only is single with postgres and no auth", () => {
    const { selection } = finalize({ ...base, clients: [], server: "hono", db: "postgres" });
    expect(selection.layout).toBe("single");
    expect(selection.db).toBe("postgres");
    expect(selection.auth).toBe("none");
  });

  test("auth without a db forces postgres with a notice", () => {
    const { selection, notices } = finalize({
      ...base,
      clients: [],
      server: "hono",
      db: "none",
      auth: "better-auth",
    });
    expect(selection.db).toBe("postgres");
    expect(notices).toContain("Better Auth requires a database; PostgreSQL selected.");
  });

  test("no server forces db and auth to none with notices", () => {
    const { selection, notices } = finalize({
      ...base,
      clients: ["astro"],
      server: "none",
      db: "postgres",
      auth: "better-auth",
    });
    expect(selection.db).toBe("none");
    expect(selection.auth).toBe("none");
    expect(notices).toContain("No server selected; database forced to none.");
    expect(notices).toContain("No server selected; auth forced to none.");
  });

  test("client plus server is a monorepo", () => {
    const { selection } = finalize({ ...base, clients: ["astro"], server: "hono" });
    expect(selection.layout).toBe("monorepo");
  });

  test("two clients without a server is a monorepo", () => {
    const { selection } = finalize({
      ...base,
      clients: ["astro", "tanstack-router"],
      server: "none",
    });
    expect(selection.layout).toBe("monorepo");
  });

  test("javascript becomes typescript with the exact warning", () => {
    const { selection, warnings } = finalize({
      ...base,
      clients: ["astro"],
      server: "none",
      language: "javascript",
    });
    expect(selection.language).toBe("typescript");
    expect(warnings).toEqual(["Wrong answer, using TypeScript instead"]);
  });

  test("monorepo tool is forced to none for a single app", () => {
    const { selection } = finalize({
      ...base,
      clients: ["astro"],
      server: "none",
      monorepoTool: "turborepo",
    });
    expect(selection.monorepoTool).toBe("none");
  });

  test("runtime defaults to bun", () => {
    const { selection } = finalize({ ...base, clients: ["astro"], server: "none" });
    expect(selection.runtime).toBe("bun");
  });

  test("the api preset resolves to a single hono app", () => {
    const { selection } = finalize(applyPreset({ ...base }, "api"));
    expect(selection.clients).toEqual([]);
    expect(selection.server).toBe("hono");
    expect(selection.db).toBe("postgres");
    expect(selection.auth).toBe("better-auth");
  });

  test("explicit clients override the preset", () => {
    const draft = applyPreset({ ...base, clients: ["astro"] }, "api");
    const { selection } = finalize(draft);
    expect(selection.clients).toEqual(["astro"]);
    expect(selection.server).toBe("hono");
  });

  test("slugifies the project name", () => {
    const { selection } = finalize({ name: "My App", clients: ["astro"], server: "none" });
    expect(selection.slug).toBe("my-app");
  });

  test("rejects path names", () => {
    expect(() => finalize({ name: "../evil", clients: ["astro"], server: "none" })).toThrow(
      "must not contain a path",
    );
  });
});

describe("buildContext", () => {
  test("monorepo app directories", () => {
    const { selection } = finalize(applyPreset({ name: "my-app" }, "hybrid"));
    const ctx = buildContext(selection);
    expect(ctx.apps.map((app) => app.dir)).toEqual(["apps/public", "apps/private", "apps/api"]);
  });

  test("monorepo package names", () => {
    const { selection } = finalize(applyPreset({ name: "my-app" }, "hybrid"));
    const ctx = buildContext(selection);
    expect(ctx.apps.map((app) => app.pkgName)).toEqual([
      "@my-app/public",
      "@my-app/private",
      "@my-app/api",
    ]);
  });

  test("appUrl prefers the private app", () => {
    const { selection } = finalize(applyPreset({ name: "my-app" }, "hybrid"));
    expect(buildContext(selection).appUrl).toBe("http://localhost:5173");
  });

  test("appUrl falls back to the public app", () => {
    const { selection } = finalize({ name: "my-app", clients: ["astro"], server: "none" });
    expect(buildContext(selection).appUrl).toBe("http://localhost:4321");
  });

  test("origins list the selected ports", () => {
    const { selection } = finalize(applyPreset({ name: "my-app" }, "hybrid"));
    expect(buildContext(selection).origins).toEqual([
      "http://localhost:4321",
      "http://localhost:5173",
      "http://localhost:3000",
    ]);
  });

  test("projectName keeps the raw name", () => {
    const { selection } = finalize({ name: "My App", clients: ["astro"], server: "none" });
    expect(buildContext(selection).projectName).toBe("My App");
  });
});
