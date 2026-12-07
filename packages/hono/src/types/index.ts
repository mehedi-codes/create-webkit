import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PinoLogger as HonoPinoLogger } from "hono-pino";
import type { BetterAuth } from "@/config/auth.js";

export type AppBindings = {
  Variables: {
    logger: HonoPinoLogger;
    db: NodePgDatabase;
    user: BetterAuth["user"];
    session: BetterAuth["session"];
  };
};
