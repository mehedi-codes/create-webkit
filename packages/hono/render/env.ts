import type { Renderer } from "../../cli/src/types.js";

const DATABASE_URL = `  DATABASE_URL: z.url({ error: "DATABASE_URL must be a valid URL" }).refine(
    (val) => {
      const url = new URL(val);
      return url.protocol === "postgresql:" || url.protocol === "postgres:";
    },
    { message: "DATABASE_URL must use postgresql:// or postgres:// protocol" },
  ),`;

const renderer: Renderer = (input) => {
  const { ctx } = input;
  const fields: string[] = [
    `  APP_NAME: z.string().default(${JSON.stringify(ctx.projectName)}),`,
    '  APP_URL: z.url().default("http://localhost:3000"),',
  ];

  if (ctx.auth === "better-auth") {
    fields.push(
      '  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),',
      '  BETTER_AUTH_TRUSTED_ORIGINS: z.string().default(""),',
      '  BETTER_AUTH_URL: z.string().default("http://localhost:3000"),',
    );
  }

  fields.push('  CORS_ORIGINS: z.string().default(""),');

  if (ctx.db === "postgres") fields.push(DATABASE_URL);

  fields.push(
    '  LOG_LEVEL: zEnum(["fatal", "error", "warn", "info", "debug", "trace"], "info"),',
    '  NODE_ENV: zEnum(["development", "production", "test"], "development"),',
    '  PORT: zStringToInteger("PORT", 3000),',
  );

  return `import { z } from "zod";
import { validateEnv, zEnum, zStringToInteger } from "@/utils/validation.js";

const envSchema = z.object({
${fields.join("\n")}
});

export const env = validateEnv(envSchema);
`;
};

export default renderer;
