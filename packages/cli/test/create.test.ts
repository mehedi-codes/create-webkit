import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createProject } from "../src/create.js";
import { makeContext } from "./helpers.js";

const packagesDir = resolve(import.meta.dir, "..", "..");
const dirs: string[] = [];

const temp = async () => {
  const dir = await mkdtemp(join(tmpdir(), "webkit-create-"));
  dirs.push(dir);
  return dir;
};

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("createProject", () => {
  test("dry-run returns the same file list as a real create", async () => {
    const root = await temp();
    const ctx = makeContext({ clients: ["astro"], server: "none" });
    const dryTarget = join(root, "dry");
    const realTarget = join(root, "real");
    const dry = await createProject({ packagesDir, target: dryTarget, ctx, dryRun: true });
    const real = await createProject({ packagesDir, target: realTarget, ctx });
    const rel = (target: string, files: string[]) =>
      files.map((file) => file.slice(target.length + 1));
    expect(rel(dryTarget, dry.files)).toEqual(rel(realTarget, real.files));
  });

  test("dry-run does not create the target", async () => {
    const root = await temp();
    const target = join(root, "dry");
    const ctx = makeContext({ clients: ["astro"], server: "none" });
    await createProject({ packagesDir, target, ctx, dryRun: true });
    expect(existsSync(target)).toBe(false);
  });

  test("dry-run does not modify an existing target", async () => {
    const root = await temp();
    const target = join(root, "existing");
    await createProject({ packagesDir, target, ctx: makeContext({ clients: ["astro"], server: "none" }) });
    const before = await readFile(join(target, "README.md"), "utf8");

    await writeFile(join(target, "README.md"), "keep me", "utf8");
    await createProject({
      packagesDir,
      target,
      ctx: makeContext({ clients: ["tanstack-router"], server: "none" }),
      dryRun: true,
      force: true,
    });
    expect(await readFile(join(target, "README.md"), "utf8")).toBe("keep me");
    expect(before).toContain("Generated locally by webkit.");
  });

  test("a real create writes rendered and copied files", async () => {
    const root = await temp();
    const target = join(root, "real");
    await createProject({
      packagesDir,
      target,
      ctx: makeContext({ clients: ["astro"], server: "none" }),
    });
    expect(existsSync(join(target, "astro.config.mjs"))).toBe(true);
    expect(existsSync(join(target, "src", "pages", "index.astro"))).toBe(true);
    const pkg = JSON.parse(await readFile(join(target, "package.json"), "utf8"));
    expect(pkg.name).toBe("my-app");
  });
});
