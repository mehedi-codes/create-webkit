import type { Renderer } from "../../cli/src/types.js";

const clean = (value: string) => value.replace(/["\r\n]/g, "");

const renderer: Renderer = (input) => {
  const { ctx } = input;
  if (ctx.server === "none") return null;

  const projectName = clean(ctx.projectName);
  const origins = ctx.origins.join(",");
  const sections = [
    [
      "# ─── Server ──────────────────────────────────────────────────",
      `APP_NAME="${projectName}"`,
      'PORT="3000"',
      'NODE_ENV="development"',
      'LOG_LEVEL="info"',
      `APP_URL="${ctx.appUrl}"`,
      `CORS_ORIGINS="${origins}"`,
    ].join("\n"),
  ];

  if (ctx.db === "postgres") {
    sections.push(
      [
        "# ─── Database (local PostgreSQL) ─────────────────────────────",
        `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/${ctx.slug}?sslmode=disable"`,
      ].join("\n"),
    );
  }

  if (ctx.auth === "better-auth") {
    sections.push(
      [
        "# ─── Authentication (Better Auth) ────────────────────────────",
        'BETTER_AUTH_URL="http://localhost:3000"',
        'BETTER_AUTH_SECRET="change-me-to-a-secret-at-least-32-characters"',
        `BETTER_AUTH_TRUSTED_ORIGINS="${origins}"`,
      ].join("\n"),
    );
  }

  return `${sections.join("\n\n")}\n`;
};

export default renderer;
