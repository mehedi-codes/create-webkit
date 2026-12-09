import { describe, expect, test } from "bun:test";

import { assertSlug, slugify } from "../src/slug.js";

describe("slugify", () => {
  test("normalizes spaces", () => {
    expect(slugify("My App")).toBe("my-app");
  });

  test("keeps underscores", () => {
    expect(slugify("my_app")).toBe("my_app");
  });

  test("collapses repeated separators", () => {
    expect(slugify("my   app")).toBe("my-app");
    expect(slugify("my--app")).toBe("my-app");
  });

  test("rejects paths", () => {
    expect(() => slugify("../evil")).toThrow("must not contain a path");
    expect(() => slugify("a/b")).toThrow("must not contain a path");
    expect(() => slugify("a\\b")).toThrow("must not contain a path");
  });
});

describe("assertSlug", () => {
  test("accepts valid slugs", () => {
    expect(assertSlug("my-app")).toBe("my-app");
    expect(assertSlug("my_app")).toBe("my_app");
    expect(assertSlug("trail-")).toBe("trail-");
  });

  test("rejects empty and leading separators", () => {
    expect(() => assertSlug("")).toThrow("must match");
    expect(() => assertSlug("-lead")).toThrow("must match");
    expect(() => assertSlug("My App")).toThrow("must match");
  });
});
