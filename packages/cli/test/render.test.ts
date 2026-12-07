import { describe, expect, test } from "bun:test";
import {
  basePackageJson,
  escapeHtml,
  pickDeps,
  pickScripts,
  stableJson,
} from "../src/render/package-json.js";
import { makeInput } from "./helpers.js";

const pkg = {
  name: "source-kit",
  description: "source",
  repository: "https://example.com/repo",
  homepage: "https://example.com",
  bugs: "https://example.com/bugs",
  funding: "https://example.com/fund",
  packageManager: "bun@1.0.0",
  scripts: { dev: "vite", build: "vite build", test: "bun test" },
  dependencies: { react: "^19.0.0", hono: "^4.0.0" },
  devDependencies: { typescript: "^5.0.0" },
};

describe("basePackageJson", () => {
  test("sets identity and drops repository metadata", () => {
    const input = makeInput({ clients: ["astro"], server: "none" }, pkg, "astro");
    const result = basePackageJson(input);
    expect(result.name).toBe("my-app");
    expect(result.version).toBe("0.0.0");
    expect(result.private).toBe(true);
    expect(result.repository).toBeUndefined();
    expect(result.homepage).toBeUndefined();
    expect(result.bugs).toBeUndefined();
    expect(result.funding).toBeUndefined();
    expect(result.packageManager).toBeUndefined();
    expect(result.description).toBeUndefined();
  });
});

describe("pick helpers", () => {
  test("picks only the requested deps", () => {
    expect(pickDeps(pkg, ["react", "missing"], "dependencies")).toEqual({ react: "^19.0.0" });
    expect(pickDeps(pkg, ["typescript"], "devDependencies")).toEqual({ typescript: "^5.0.0" });
  });

  test("picks only the requested scripts", () => {
    expect(pickScripts(pkg, ["dev", "build", "missing"])).toEqual({
      dev: "vite",
      build: "vite build",
    });
  });

  test("stableJson ends with a newline", () => {
    expect(stableJson({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });

  test("escapeHtml escapes all five characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});
