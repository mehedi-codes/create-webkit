import { describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..", "..", "..");
const cli = resolve(root, "apps", "cli", "src", "index.ts");
const repoRootPackage = resolve(root, "package.json");

const runCli = (args: string[], cwd: string) =>
  Bun.spawnSync([process.execPath, cli, ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, CI: "1" },
  });

const decoder = new TextDecoder();

describe("bin entry smoke", () => {
  test("repo root package exposes the create-webkit bin and webkit script", async () => {
    const pkg = (await Bun.file(repoRootPackage).json()) as {
      bin?: Record<string, string>;
      scripts?: Record<string, string>;
    };

    expect(pkg.bin?.["create-webkit"]).toBe("./apps/cli/src/index.ts");
    expect(pkg.scripts?.webkit).toBe("bun apps/cli/src/index.ts");
  });

  test("bun run webkit -- --help prints command usage", () => {
    const result = Bun.spawnSync([process.execPath, "run", "webkit", "--", "--help"], {
      cwd: root,
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, CI: "1" },
    });

    const text = decoder.decode(result.stdout) + decoder.decode(result.stderr);

    expect(result.exitCode).toBe(0);
    expect(text).toContain("USAGE");
    expect(text).toContain("create-webkit create");
  });

  test("direct bin-style entry supports create --dry-run", async () => {
    const dir = await mkdtemp(join(tmpdir(), "webkit-bin-"));
    try {
      const result = runCli(["create", "smoke-app", "--preset", "site", "--yes", "--dry-run"], dir);
      const text = decoder.decode(result.stdout) + decoder.decode(result.stderr);

      expect(result.exitCode).toBe(0);
      expect(text).toContain("Dry run complete. No files were written.");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
