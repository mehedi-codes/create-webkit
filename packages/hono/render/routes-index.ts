import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => {
  const { ctx } = input;
  const withAuth = ctx.auth === "better-auth";
  const title = JSON.stringify(`${ctx.projectName} API`);

  const imports = [
    'import type { OpenAPIHono } from "@hono/zod-openapi";',
    ...(withAuth ? ['import { auth } from "@/config/auth.js";'] : []),
    'import { exampleRoutes } from "@/modules/example/example.api.js";',
    'import type { AppBindings } from "@/types/index.js";',
    'import { docsPage } from "@/views/docs-page.js";',
    'import { landingPage } from "@/views/landing-page.js";',
  ];

  const authRoute = withAuth
    ? '    .on(["POST", "GET"], "/api/v1/auth/*", (c) => auth.handler(c.req.raw))\n'
    : "";

  const openApiHandler = withAuth
    ? `    .get("/api/v1/openapi.json", async (c) => {
      const appSpec = app.getOpenAPIDocument({
        info: { title: ${title}, version: "0.1.0" },
        openapi: "3.1.0",
        tags: [{ description: "Example CRUD operations", name: "Example" }],
      });
      const authSpec = await auth.api.generateOpenAPISchema();

      const tagOverrides: Record<string, { name: string; description: string }> = {
        Default: {
          description: "Authentication — sign in, sign up, sessions, email verification",
          name: "Auth",
        },
      };
      const mergedTags = [
        ...(appSpec.tags ?? []),
        ...(authSpec.tags ?? []).map(
          (t: { name: string; description?: string }) => tagOverrides[t.name] ?? t,
        ),
      ];

      const authPaths: Record<string, unknown> = {};
      for (const [path, value] of Object.entries(authSpec.paths ?? {})) {
        if (path === "/open-api/generate-schema" || path === "/reference") continue;
        const prefixedPath = \`/api/v1/auth\${path}\`;
        const operations = value as Record<string, unknown>;
        if (operations) {
          for (const [, op] of Object.entries(operations)) {
            const tags = (op as { tags?: string[] })?.tags;
            if (tags) {
              (op as { tags: string[] }).tags = tags.map(
                (tag: string) => tagOverrides[tag]?.name ?? tag,
              );
            }
          }
        }
        authPaths[prefixedPath] = value;
      }
      return c.json({
        ...appSpec,
        paths: { ...appSpec.paths, ...authPaths },
        tags: mergedTags,
        components: {
          ...appSpec.components,
          ...authSpec.components,
          schemas: { ...appSpec.components?.schemas, ...authSpec.components?.schemas },
          securitySchemes: {
            ...appSpec.components?.securitySchemes,
            ...authSpec.components?.securitySchemes,
          },
        },
      });
    })`
    : `    .get("/api/v1/openapi.json", (c) => {
      const appSpec = app.getOpenAPIDocument({
        info: { title: ${title}, version: "0.1.0" },
        openapi: "3.1.0",
        tags: [{ description: "Example CRUD operations", name: "Example" }],
      });
      return c.json(appSpec);
    })`;

  return `${imports.join("\n")}

export const registerRoutes = (app: OpenAPIHono<AppBindings>) => {
  return app
    .get("/", (c) => c.html(landingPage))
    .get("/health", (c) => c.json({ status: "ok" }))
    .get("/error", () => {
      throw new Error("This is a test error");
    })
${authRoute}    .route("/api/v1/example", exampleRoutes)
${openApiHandler}
    .get("/api/v1/docs", (c) => c.html(docsPage));
};
`;
};

export default renderer;
