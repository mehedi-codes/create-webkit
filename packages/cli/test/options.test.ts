import { describe, expect, test } from "bun:test";
import {
  AUTH,
  CLIENTS,
  DATABASES,
  MONOREPO_TOOLS,
  RUNTIMES,
  SERVERS,
  findOption,
} from "../src/options.js";
import { PRESETS, isPresetName } from "../src/presets.js";

describe("option catalog", () => {
  test("enabled values are the supported ones", () => {
    expect(CLIENTS.filter((option) => option.status === "enabled").map((option) => option.value)).toEqual([
      "astro",
      "tanstack-router",
    ]);
    expect(SERVERS.filter((option) => option.status === "enabled").map((option) => option.value)).toEqual([
      "hono",
      "none",
    ]);
    expect(RUNTIMES.every((option) => option.status === "enabled")).toBe(true);
    expect(AUTH.filter((option) => option.status === "enabled").map((option) => option.value)).toEqual([
      "none",
      "better-auth",
    ]);
    expect(
      MONOREPO_TOOLS.filter((option) => option.status === "enabled").map((option) => option.value),
    ).toEqual(["none", "turborepo", "vite-plus"]);
  });

  test("client statuses match the spec", () => {
    expect(findOption(CLIENTS, "astro")?.status).toBe("enabled");
    expect(findOption(CLIENTS, "tanstack-router")?.status).toBe("enabled");
    for (const value of ["next", "react-native", "tanstack-start"]) {
      expect(findOption(CLIENTS, value)?.status).toBe("coming-soon");
    }
  });

  test("databases contain no cloud provider", () => {
    const values = DATABASES.map((option) => option.value);
    expect(values).toEqual(["none", "postgres", "mysql", "mongodb", "sqlite"]);
    expect(values).not.toContain("neon");
    expect(values).not.toContain("supabase");
    expect(values).not.toContain("planetscale");
  });
});

describe("presets", () => {
  test("hybrid selects both clients", () => {
    expect(PRESETS.hybrid.clients).toEqual(["astro", "tanstack-router"]);
  });

  test("isPresetName rejects unknown values", () => {
    expect(isPresetName("unknown")).toBe(false);
    expect(isPresetName("site")).toBe(true);
  });
});
