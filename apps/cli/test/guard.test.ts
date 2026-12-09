import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { scanProject } from "../src/guard.js";

const dirs: string[] = [];

const temp = async () => {
  const dir = await mkdtemp(join(tmpdir(), "webkit-guard-"));
  dirs.push(dir);
  return dir;
};

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("scanProject", () => {
  test("a clean localhost project is ok", async () => {
    const dir = await temp();
    await writeFile(
      join(dir, "index.ts"),
      [
        "const base = 'http://localhost:3000/api';",
        "const loopback = 'http://127.0.0.1:8080';",
        "const v6 = 'http://[::1]:5173';",
        "const telemetry = 'ASTRO_TELEMETRY_DISABLED=1';",
        "const turbo = 'TURBO_TELEMETRY_DISABLED=1';",
        "export { base, loopback, v6, telemetry, turbo };",
      ].join("\n"),
    );
    await writeFile(
      join(dir, "package.json"),
      JSON.stringify({ name: "clean", dependencies: { zod: "^4.0.0" } }, null, 2),
    );

    const result = await scanProject(dir);

    expect(result).toEqual({ ok: true, violations: [] });
  });

  test("a remote URL is a violation", async () => {
    const dir = await temp();
    await writeFile(join(dir, "index.html"), '<a href="https://example.com">example</a>');

    const result = await scanProject(dir);

    expect(result.ok).toBe(false);
    expect(result.violations).toContain("index.html: https://example.com");
  });

  test("a forbidden dependency is a violation", async () => {
    const dir = await temp();
    await writeFile(
      join(dir, "package.json"),
      JSON.stringify({ name: "bad", dependencies: { nodemailer: "^7.0.0" } }, null, 2),
    );

    const result = await scanProject(dir);

    expect(result.ok).toBe(false);
    expect(result.violations).toContain("package.json: dependency nodemailer");
  });

  test("a remote font URL is a violation", async () => {
    const dir = await temp();
    await writeFile(
      join(dir, "app.css"),
      "@import url('https://fonts.googleapis.com/css2?family=Inter');",
    );

    const result = await scanProject(dir);

    expect(result.ok).toBe(false);
    expect(result.violations.some((violation) => violation.includes("fonts.googleapis.com"))).toBe(
      true,
    );
  });

  test("the SVG namespace is allowed", async () => {
    const dir = await temp();
    await mkdir(join(dir, "assets"), { recursive: true });
    await writeFile(
      join(dir, "assets/logo.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"/></svg>',
    );

    const result = await scanProject(dir);

    expect(result).toEqual({ ok: true, violations: [] });
  });

  test("ignores node_modules", async () => {
    const dir = await temp();
    await mkdir(join(dir, "node_modules/dep"), { recursive: true });
    await writeFile(join(dir, "node_modules/dep/index.ts"), "fetch('https://example.com');");

    const result = await scanProject(dir);

    expect(result).toEqual({ ok: true, violations: [] });
  });

  test("ignores node_modules nested in a workspace app", async () => {
    const dir = await temp();
    await mkdir(join(dir, "apps/api/node_modules/dep"), { recursive: true });
    await writeFile(
      join(dir, "apps/api/node_modules/dep/index.ts"),
      "fetch('https://registry.npmjs.org/pkg');",
    );

    const result = await scanProject(dir);

    expect(result).toEqual({ ok: true, violations: [] });
  });

  test("ignores build output nested in a workspace app", async () => {
    const dir = await temp();
    await mkdir(join(dir, "apps/public/dist"), { recursive: true });
    await writeFile(
      join(dir, "apps/public/dist/index.html"),
      '<a href="https://example.com">x</a>',
    );

    const result = await scanProject(dir);

    expect(result).toEqual({ ok: true, violations: [] });
  });
});
