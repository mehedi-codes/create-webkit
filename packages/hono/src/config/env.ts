import { z } from "zod";
import { validateEnv, zEnum, zStringToInteger } from "@/utils/validation.js";

const envSchema = z.object({
  APP_NAME: z.string().default("Typescript API Kit"),
  APP_URL: z.url().default("http://localhost:3000"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_TRUSTED_ORIGINS: z.string().default(""),
  BETTER_AUTH_URL: z.string().default("http://localhost:3000"),
  CORS_ORIGINS: z.string().default(""),
  DATABASE_URL: z.url({ error: "DATABASE_URL must be a valid URL" }).refine(
    (val) => {
      const url = new URL(val);
      return url.protocol === "postgresql:" || url.protocol === "postgres:";
    },
    { message: "DATABASE_URL must use postgresql:// or postgres:// protocol" },
  ),
  LOG_LEVEL: zEnum(["fatal", "error", "warn", "info", "debug", "trace"], "info"),
  NODE_ENV: zEnum(["development", "production", "test"], "development"),
  PORT: zStringToInteger("PORT", 3000),
});

export const env = validateEnv(envSchema);