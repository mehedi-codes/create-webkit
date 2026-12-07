import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Conditions, Manifest } from "./types.js";

const conditionSchema = z.record(z.string(), z.union([z.string(), z.boolean()]));

const manifestSchema = z.object({
  id: z.string(),
  kind: z.enum(["client", "server"]),
  files: z.array(
    z.object({
      path: z.string(),
      when: conditionSchema.optional(),
      unless: conditionSchema.optional(),
      output: z.string().optional(),
    }),
  ),
  render: z.record(z.string(), z.string()).optional(),
});

export async function loadManifest(packagesDir: string, id: string): Promise<Manifest> {
  const raw = await readFile(join(packagesDir, id, "kit.manifest.json"), "utf8");
  return manifestSchema.parse(JSON.parse(raw)) as Manifest;
}

export function matchesConditions(
  conditions: Conditions | undefined,
  mode: "when" | "unless",
  values: Record<string, string | boolean>,
) {
  if (!conditions) return true;
  return Object.entries(conditions).every(([key, expected]) =>
    mode === "when" ? values[key] === expected : values[key] !== expected,
  );
}

export function matchesRule(
  rule: { when?: Conditions; unless?: Conditions },
  values: Record<string, string | boolean>,
) {
  return matchesConditions(rule.when, "when", values) &&
    matchesConditions(rule.unless, "unless", values);
}
