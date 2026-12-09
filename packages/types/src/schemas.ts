import { z } from "zod";

export const clientIdSchema = z.enum(["astro", "tanstack-router"]);
export const serverIdSchema = z.enum(["hono", "none"]);
export const runtimeIdSchema = z.enum(["bun", "node"]);
export const dbIdSchema = z.enum(["none", "postgres"]);
export const authIdSchema = z.enum(["none", "better-auth"]);
export const apiIdSchema = z.literal("rest");
export const layoutSchema = z.enum(["single", "monorepo"]);
export const monorepoToolSchema = z.enum(["none", "turborepo", "vite-plus"]);

export const selectionSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  clients: z.array(clientIdSchema),
  server: serverIdSchema,
  runtime: runtimeIdSchema,
  language: z.literal("typescript"),
  api: apiIdSchema,
  db: dbIdSchema,
  auth: authIdSchema,
  layout: layoutSchema,
  monorepoTool: monorepoToolSchema,
});

export const draftSchema = z.object({
  name: z.string().optional(),
  clients: z.array(clientIdSchema).optional(),
  server: serverIdSchema.optional(),
  runtime: runtimeIdSchema.optional(),
  language: z.enum(["typescript", "javascript"]).optional(),
  api: apiIdSchema.optional(),
  db: dbIdSchema.optional(),
  auth: authIdSchema.optional(),
  monorepoTool: monorepoToolSchema.optional(),
});
