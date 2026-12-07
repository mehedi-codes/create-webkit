import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadManifest, matchesRule } from "../src/manifest.js";

const dirs: string[] = [];

const kitDir = async (manifest: unknown) => {
  const root = await mkdtemp(join(tmpdir(), "webkit-manifest-"));
  dirs.push(root);
  await mkdir(join(root, "kit"));
  await writeFile(join(root, "kit", "kit.manifest.json"), JSON.stringify(manifest), "utf8");
  return root;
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
