import type { AuthId, ClientId, DbId, ServerId } from "@webkit/types";

export type Preset = {
  clients: ClientId[];
  server: ServerId;
  db: DbId;
  auth: AuthId;
};

export const PRESETS = {
  site: { clients: ["astro"], server: "none", db: "none", auth: "none" },
  app: { clients: ["tanstack-router"], server: "none", db: "none", auth: "none" },
  api: { clients: [], server: "hono", db: "postgres", auth: "better-auth" },
  fullstack: {
    clients: ["tanstack-router"],
    server: "hono",
    db: "postgres",
    auth: "better-auth",
  },
  hybrid: {
    clients: ["astro", "tanstack-router"],
    server: "hono",
    db: "postgres",
    auth: "better-auth",
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

export const isPresetName = (value: string): value is PresetName => value in PRESETS;
