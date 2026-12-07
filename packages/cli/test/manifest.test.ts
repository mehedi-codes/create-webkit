import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadManifest, matchesRule } from "../src/manifest.js";
import { NEVER_COPY, NEVER_COPY_GLOBS, expandRulePaths, selectFiles } from "../src/compose.js";
import type { Manifest } from "../src/types.js";
import { glob } from "tinyglobby";
import { resolve } from "node:path";
import { existsSync } from "node:fs";

const dirs: string[] = [];

const kitDir = async (manifest: unknown) => {
  const root = await mkdtemp(join(tmpdir(), "webkit-manifest-"));
  dirs.push(root);
  await mkdir(join(root, "kit"));
  await writeFile(join(root, "kit", "kit.manifest.json"), JSON.stringify(manifest), "utf8");
  return root;
};

const setup = async (manifest: Manifest, files: string[]) => {
  const root = await mkdtemp(join(tmpdir(), "webkit-select-"));
  dirs.push(root);
  for (const file of files) {
    await mkdir(join(root, file, ".."), { recursive: true });
    await writeFile(join(root, file), file, "utf8");
  }
  return { root, manifest };
};

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("loadManifest", () => {
  test("parses a valid manifest", async () => {
    const root = await kitDir({
      id: "kit",
      kind: "client",
      files: [{ path: "src/**", when: { auth: "better-auth" } }],
      render: { "package.json": "./render/package-json.ts" },
    });
    const manifest = await loadManifest(root, "kit");
    expect(manifest.id).toBe("kit");
    expect(manifest.files).toHaveLength(1);
    expect(manifest.render?.["package.json"]).toBe("./render/package-json.ts");
  });

  test("rejects a missing files array", async () => {
    const root = await kitDir({ id: "kit", kind: "client" });
    await expect(loadManifest(root, "kit")).rejects.toThrow();
  });
});

describe("matchesRule", () => {
  test("when requires every condition", () => {
    const rule = { when: { auth: "better-auth", db: "postgres" } };
    expect(matchesRule(rule, { auth: "better-auth", db: "postgres" })).toBe(true);
    expect(matchesRule(rule, { auth: "better-auth", db: "none" })).toBe(false);
  });

  test("unless rejects any match", () => {
    const rule = { unless: { auth: "none" } };
    expect(matchesRule(rule, { auth: "none" })).toBe(false);
    expect(matchesRule(rule, { auth: "better-auth" })).toBe(true);
  });

  test("a rule with when and unless must satisfy both", () => {
    const rule = { when: { db: "postgres" }, unless: { auth: "none" } };
    expect(matchesRule(rule, { db: "postgres", auth: "better-auth" })).toBe(true);
    expect(matchesRule(rule, { db: "postgres", auth: "none" })).toBe(false);
    expect(matchesRule(rule, { db: "none", auth: "better-auth" })).toBe(false);
  });
});

describe("selectFiles", () => {
  test("when excludes files when the condition does not match", async () => {
    const { root, manifest } = await setup(
      { id: "kit", kind: "client", files: [{ path: "src/auth.ts", when: { auth: "better-auth" } }] },
      ["src/auth.ts"],
    );
    expect(await selectFiles(root, manifest, { auth: "none" })).toEqual([]);
    expect(await selectFiles(root, manifest, { auth: "better-auth" })).toEqual([
      { dest: "src/auth.ts", src: "src/auth.ts" },
    ]);
  });

  test("unless excludes files when the condition matches", async () => {
    const { root, manifest } = await setup(
      { id: "kit", kind: "client", files: [{ path: "src/plain.ts", unless: { auth: "better-auth" } }] },
      ["src/plain.ts"],
    );
    expect(await selectFiles(root, manifest, { auth: "none" })).toEqual([
      { dest: "src/plain.ts", src: "src/plain.ts" },
    ]);
    expect(await selectFiles(root, manifest, { auth: "better-auth" })).toEqual([]);
  });

  test("overlapping rules dedupe", async () => {
    const { root, manifest } = await setup(
      { id: "kit", kind: "client", files: [{ path: "src/**" }, { path: "src/a.ts" }] },
      ["src/a.ts", "src/b.ts"],
    );
    const selected = await selectFiles(root, manifest, {});
    expect(selected.map((file) => file.dest).sort()).toEqual(["src/a.ts", "src/b.ts"]);
  });

  test("NEVER_COPY is respected even if a rule matches", async () => {
    const { root, manifest } = await setup(
      { id: "kit", kind: "client", files: [{ path: "**" }] },
      ["src/a.ts", "README.md", "bun.lock"],
    );
    expect(await selectFiles(root, manifest, {})).toEqual([{ dest: "src/a.ts", src: "src/a.ts" }]);
  });

  test("render keys are always selected with an empty src", async () => {
    const { root, manifest } = await setup(
      {
        id: "kit",
        kind: "client",
        files: [],
        render: { "package.json": "./render/package-json.ts" },
      },
      [],
    );
    expect(await selectFiles(root, manifest, {})).toEqual([{ dest: "package.json", src: "" }]);
  });

  test("output renames a single file and keeps the original src", async () => {
    const { root, manifest } = await setup(
      { id: "kit", kind: "client", files: [{ path: "src/full.ts", output: "src/index.ts" }] },
      ["src/full.ts"],
    );
    expect(await selectFiles(root, manifest, {})).toEqual([
      { dest: "src/index.ts", src: "src/full.ts" },
    ]);
  });
});

describe("kit manifests", () => {
  const packagesDir = resolve(import.meta.dir, "..", "..");
  const kits = ["astro", "tanstack-router", "hono"];
  const conditionKeys = new Set(["auth", "db", "server", "runtime", "layout", "monorepoTool"]);

  for (const id of kits) {
    test(`${id} covers every kit file`, async () => {
      const kitDir = join(packagesDir, id);
      const manifest = await loadManifest(packagesDir, id);
      const covered = new Set(await expandRulePaths(kitDir, manifest));
      for (const key of Object.keys(manifest.render ?? {})) covered.add(key);

      const walked = await glob("**/*", {
        cwd: kitDir,
        onlyFiles: true,
        ignore: NEVER_COPY_GLOBS,
      });
      const missing = walked.filter((file) => !covered.has(file) && !NEVER_COPY.has(file));
      expect(missing).toEqual([]);
    });

    test(`${id} render keys and conditions are valid`, async () => {
      const kitDir = join(packagesDir, id);
      const manifest = await loadManifest(packagesDir, id);
      for (const key of Object.keys(manifest.render ?? {})) {
        expect(key.includes("..")).toBe(false);
        expect(key.startsWith("/")).toBe(false);
        // `.env.example` is render-only for the frontend kits.
        if (key !== ".env.example") expect(existsSync(join(kitDir, key))).toBe(true);
      }
      for (const rule of manifest.files) {
        for (const condition of [rule.when, rule.unless]) {
          for (const name of Object.keys(condition ?? {})) {
            expect(conditionKeys.has(name)).toBe(true);
          }
        }
      }
    });
  }
});
