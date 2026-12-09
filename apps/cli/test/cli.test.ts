import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CLI = resolve(import.meta.dir, "..", "src", "index.ts");
const dirs: string[] = [];

const temp = async () => {
  const dir = await mkdtemp(join(tmpdir(), "webkit-cli-"));
  dirs.push(dir);
  return dir;
};

const runCli = async (cwd: string, args: string[]) => {
  const proc = Bun.spawn(["bun", "run", CLI, ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  const exitCode = await proc.exited;
  return { exitCode, stdout, stderr };
};

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("CLI create (spawn, non-interactive)", () => {
  test("create demo --preset site --yes --no-install exits 0", async () => {
    const cwd = await temp();
    const { exitCode, stdout } = await runCli(cwd, [
      "create",
      "demo",
      "--preset",
      "site",
      "--yes",
      "--no-install",
    ]);
    expect(exitCode).toBe(0);
    expect(stdout).toContain("Project   demo");
  });

  test("create demo --preset site --yes --lang js exits 0 and warns", async () => {
    const cwd = await temp();
    const { exitCode, stdout } = await runCli(cwd, [
      "create",
      "demo",
      "--preset",
      "site",
      "--yes",
      "--lang",
      "js",
    ]);
    expect(exitCode).toBe(0);
    expect(stdout).toContain("Wrong answer, using TypeScript instead");
  });

  test("create demo --preset site --yes --server express exits 1 with coming-soon", async () => {
    const cwd = await temp();
    const { exitCode, stdout } = await runCli(cwd, [
      "create",
      "demo",
      "--preset",
      "site",
      "--yes",
      "--server",
      "express",
    ]);
    expect(exitCode).toBe(1);
    expect(stdout).toContain("Express is coming soon.");
  });

  test("create demo --clients none --server none --yes exits 1 with pick message", async () => {
    const cwd = await temp();
    const { exitCode, stdout, stderr } = await runCli(cwd, [
      "create",
      "demo",
      "--clients",
      "none",
      "--server",
      "none",
      "--yes",
    ]);
    expect(exitCode).toBe(1);
    expect(stdout + stderr).toContain("Pick at least one client or a server.");
  });

  test("create demo --preset api --yes --db none forces postgres", async () => {
    const cwd = await temp();
    const { exitCode } = await runCli(cwd, [
      "create",
      "demo",
      "--preset",
      "api",
      "--yes",
      "--db",
      "none",
    ]);
    expect(exitCode).toBe(0);
    const env = await readFile(join(cwd, "demo", ".env.example"), "utf8");
    expect(env).toContain("DATABASE_URL=");
  });

  test("create demo --preset site --yes --db postgres forces db none", async () => {
    const cwd = await temp();
    const { exitCode } = await runCli(cwd, [
      "create",
      "demo",
      "--preset",
      "site",
      "--yes",
      "--db",
      "postgres",
    ]);
    expect(exitCode).toBe(0);
    expect(existsSync(join(cwd, "demo", ".env.example"))).toBe(false);
  });

  test("create demo --preset unknown --yes exits 1", async () => {
    const cwd = await temp();
    const { exitCode } = await runCli(cwd, ["create", "demo", "--preset", "unknown", "--yes"]);
    expect(exitCode).toBe(1);
  });

  test("create ../evil --preset site --yes exits 1", async () => {
    const cwd = await temp();
    const { exitCode } = await runCli(cwd, ["create", "../evil", "--preset", "site", "--yes"]);
    expect(exitCode).toBe(1);
  });
});
