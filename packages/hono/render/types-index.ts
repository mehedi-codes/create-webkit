import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => {
  const { ctx } = input;
  const withAuth = ctx.auth === "better-auth";
  const withDb = ctx.db === "postgres";

  const imports = [
    ...(withDb ? ['import type { NodePgDatabase } from "drizzle-orm/node-postgres";'] : []),
    'import type { PinoLogger as HonoPinoLogger } from "hono-pino";',
    ...(withAuth ? ['import type { BetterAuth } from "@/config/auth.js";'] : []),
  ];

  const variables = [
    "    logger: HonoPinoLogger;",
    ...(withDb ? ["    db: NodePgDatabase;"] : []),
    ...(withAuth ? ['    user: BetterAuth["user"];', '    session: BetterAuth["session"];'] : []),
  ];

  return `${imports.join("\n")}

export type AppBindings = {
  Variables: {
${variables.join("\n")}
  };
};
`;
};

export default renderer;
