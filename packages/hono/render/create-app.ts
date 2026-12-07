import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => {
  const withDb = input.ctx.db === "postgres";
  const imports = [
    'import { compress } from "hono/compress";',
    'import { cors } from "hono/cors";',
    'import { requestId } from "hono/request-id";',
    'import { secureHeaders } from "hono/secure-headers";',
    'import { env } from "@/config/env.js";',
    'import { favicon } from "@/middlewares/favicon.js";',
    'import { notFound } from "@/middlewares/not-found.js";',
    'import { onError } from "@/middlewares/on-error.js";',
    'import { pinoLogger } from "@/middlewares/pino-logger.js";',
    ...(withDb ? ['import { setDb } from "@/middlewares/set-db.js";'] : []),
    'import { createHono } from "./create-hono.js";',
  ];

  return `${imports.join("\n")}

export const createApp = () => {
  const app = createHono();
  const corsOrigins = env.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.use("*", cors({ origin: corsOrigins.length > 0 ? corsOrigins : "*" }));
  app.use("*", secureHeaders());
  app.use("*", requestId());
  app.use("*", favicon("📓"));
  app.use("*", pinoLogger());
${withDb ? '  app.use("*", setDb());\n' : ""}  app.use("*", compress());
  app.notFound(notFound);
  app.onError(onError);
  return app;
};
`;
};

export default renderer;
