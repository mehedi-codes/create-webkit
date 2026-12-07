import { compress } from "hono/compress";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { env } from "@/config/env.js";
import { favicon } from "@/middlewares/favicon.js";
import { notFound } from "@/middlewares/not-found.js";
import { onError } from "@/middlewares/on-error.js";
import { pinoLogger } from "@/middlewares/pino-logger.js";
import { setDb } from "@/middlewares/set-db.js";
import { createHono } from "./create-hono.js";

export const createApp = () => {
  const app = createHono();
  const trustedOrigins = env.BETTER_AUTH_TRUSTED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.use("*", cors({ origin: trustedOrigins.length > 0 ? trustedOrigins : "*" }));
  app.use("*", secureHeaders());
  app.use("*", requestId());
  app.use("*", favicon("📓"));
  app.use("*", pinoLogger());
  app.use("*", setDb());
  app.use("*", compress());
  app.notFound(notFound);
  app.onError(onError);
  return app;
};
