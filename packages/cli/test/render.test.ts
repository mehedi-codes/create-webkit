import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  basePackageJson,
  escapeHtml,
  pickDeps,
  pickScripts,
  stableJson,
} from "../src/render/package-json.js";
import { makeInput, makeContext } from "./helpers.js";
import type { Draft } from "../src/resolve.js";
import { renderAgents, renderReadme } from "../src/render/readme.js";
import type { PackageJson, Renderer } from "../src/types.js";

const packagesDir = resolve(import.meta.dir, "..", "..");

const kitPackage = async (kit: string) =>
  JSON.parse(await readFile(join(packagesDir, kit, "package.json"), "utf8")) as PackageJson;

const render = async (
  kit: string,
  file: string,
  draft: Draft,
  id?: "astro" | "tanstack-router" | "hono",
) => {
  const mod = (await import(`../../${kit}/render/${file}.ts`)) as { default: Renderer };
  return mod.default(makeInput(draft, await kitPackage(kit), id));
};

const full: Draft = { clients: [], server: "hono", db: "postgres", auth: "better-auth" };
const dbOnly: Draft = { clients: [], server: "hono", db: "postgres", auth: "none" };
const bare: Draft = { clients: [], server: "hono", db: "none", auth: "none" };
const nodeRuntime: Draft = { ...full, runtime: "node" };


const pkg = {
  name: "source-kit",
  description: "source",
  repository: "https://example.com/repo",
  homepage: "https://example.com",
  bugs: "https://example.com/bugs",
  funding: "https://example.com/fund",
  packageManager: "bun@1.0.0",
  scripts: { dev: "vite", build: "vite build", test: "bun test" },
  dependencies: { react: "^19.0.0", hono: "^4.0.0" },
  devDependencies: { typescript: "^5.0.0" },
};

describe("basePackageJson", () => {
  test("sets identity and drops repository metadata", () => {
    const input = makeInput({ clients: ["astro"], server: "none" }, pkg, "astro");
    const result = basePackageJson(input);
    expect(result.name).toBe("my-app");
    expect(result.version).toBe("0.0.0");
    expect(result.private).toBe(true);
    expect(result.repository).toBeUndefined();
    expect(result.homepage).toBeUndefined();
    expect(result.bugs).toBeUndefined();
    expect(result.funding).toBeUndefined();
    expect(result.packageManager).toBeUndefined();
    expect(result.description).toBeUndefined();
  });
});

describe("pick helpers", () => {
  test("picks only the requested deps", () => {
    expect(pickDeps(pkg, ["react", "missing"], "dependencies")).toEqual({ react: "^19.0.0" });
    expect(pickDeps(pkg, ["typescript"], "devDependencies")).toEqual({ typescript: "^5.0.0" });
  });

  test("picks only the requested scripts", () => {
    expect(pickScripts(pkg, ["dev", "build", "missing"])).toEqual({
      dev: "vite",
      build: "vite build",
    });
  });

  test("stableJson ends with a newline", () => {
    expect(stableJson({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });

  test("escapeHtml escapes all five characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});

describe("hono renderers", () => {
  const json = async (draft: Draft, file = "package-json") =>
    JSON.parse((await render("hono", file, draft)) as string) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
      scripts: Record<string, string>;
      name: string;
    };

  test("full api package.json includes auth, db, and their scripts", async () => {
    const pkg = await json(full);
    expect(pkg.name).toBe("my-app");
    expect(pkg.dependencies["better-auth"]).toBeDefined();
    expect(pkg.dependencies.pg).toBeDefined();
    expect(pkg.dependencies["drizzle-orm"]).toBeDefined();
    expect(pkg.devDependencies["drizzle-kit"]).toBeDefined();
    expect(pkg.devDependencies["@types/react"]).toBeDefined();
    expect(pkg.scripts["db:push"]).toBeDefined();
    expect(pkg.scripts["db:auth"]).toBeDefined();
    expect(pkg.scripts["email:dev"]).toBeDefined();
    expect(pkg.scripts.dev).toContain("bun run --watch");
  });

  test("node runtime uses tsx", async () => {
    const pkg = await json(nodeRuntime);
    expect(pkg.devDependencies.tsx).toBeDefined();
    expect(pkg.scripts.dev).toContain("--import tsx");
  });

  test("db-only package.json has no auth", async () => {
    const pkg = await json(dbOnly);
    expect(pkg.dependencies.pg).toBeDefined();
    expect(pkg.dependencies["better-auth"]).toBeUndefined();
    expect(pkg.scripts["db:push"]).toBeDefined();
    expect(pkg.scripts["email:dev"]).toBeUndefined();
  });

  test("bare package.json has no auth or db", async () => {
    const pkg = await json(bare);
    expect(pkg.dependencies.hono).toBeDefined();
    expect(pkg.dependencies.zod).toBeDefined();
    expect(pkg.dependencies.pg).toBeUndefined();
    expect(pkg.dependencies["better-auth"]).toBeUndefined();
    expect(pkg.devDependencies["drizzle-kit"]).toBeUndefined();
    expect(pkg.scripts["db:push"]).toBeUndefined();
    expect(pkg.scripts["email:dev"]).toBeUndefined();
  });

  test("never ships removed packages", async () => {
    const raw = (await render("hono", "package-json", full)) as string;
    expect(raw).not.toContain("@neondatabase/serverless");
    expect(raw).not.toContain("nodemailer");
    expect(raw).not.toContain("@scalar/hono-api-reference");
  });

  test("env-example renders local values only", async () => {
    const env = (await render("hono", "env-example", full)) as string;
    expect(env).toContain('APP_NAME="my-app"');
    expect(env).toContain("postgresql://postgres:postgres@localhost:5432/my-app");
    expect(env).toContain("BETTER_AUTH_SECRET");
    expect(env).not.toContain("GOOGLE");
    expect(env).not.toContain("neon");
    expect(env).not.toContain("https://");
  });

  test("env-example omits auth when unselected", async () => {
    const env = (await render("hono", "env-example", dbOnly)) as string;
    expect(env).toContain("DATABASE_URL");
    expect(env).not.toContain("BETTER_AUTH");
  });

  test("env-example omits db and auth when unselected", async () => {
    const env = (await render("hono", "env-example", bare)) as string;
    expect(env).not.toContain("DATABASE_URL");
    expect(env).not.toContain("BETTER_AUTH");
  });

  test("env-example strips quotes from the project name", async () => {
    const env = (await render("hono", "env-example", { ...bare, name: 'my"app' })) as string;
    expect(env).toContain('APP_NAME="myapp"');
  });

  test("routes-index without auth has no auth wiring", async () => {
    const routes = (await render("hono", "routes-index", bare)) as string;
    expect(routes).not.toContain("auth.handler");
    expect(routes).not.toContain("authSpec");
    expect(routes).toContain("/api/v1/docs");
    expect(routes).toContain("my-app API");
  });

  test("routes-index with auth merges the auth spec", async () => {
    const routes = (await render("hono", "routes-index", full)) as string;
    expect(routes).toContain("auth.handler");
    expect(routes).toContain("authSpec");
  });

  test("types-index without auth or db has no bindings", async () => {
    const types = (await render("hono", "types-index", bare)) as string;
    expect(types).not.toContain("BetterAuth");
    expect(types).not.toContain("db:");
  });

  test("types-index adds db and auth bindings", async () => {
    const types = (await render("hono", "types-index", full)) as string;
    expect(types).toContain("NodePgDatabase");
    expect(types).toContain("BetterAuth");
  });

  test("create-app without db has no setDb", async () => {
    const app = (await render("hono", "create-app", bare)) as string;
    expect(app).not.toContain("setDb");
  });

  test("create-app with db mounts setDb", async () => {
    const app = (await render("hono", "create-app", dbOnly)) as string;
    expect(app).toContain('app.use("*", setDb());');
  });

  test("email-layout has no remote links", async () => {
    const layout = (await render("hono", "email-layout", full)) as string;
    expect(layout).not.toContain("https://");
    expect(layout).toContain('{"my-app"}');
  });

  test("email-layout is null without auth", async () => {
    expect(await render("hono", "email-layout", bare)).toBeNull();
  });

  test("the minimal example route has no auth or service imports", async () => {
    const source = await readFile(
      join(packagesDir, "hono", "src", "modules", "example", "example.api.minimal.ts"),
      "utf8",
    );
    expect(source).not.toContain("verifyAuth");
    expect(source).not.toContain("postServices");
    expect(source).not.toContain("example.service");
  });

  test("hono snapshots", async () => {
    for (const file of [
      "package-json",
      "env-example",
      "env",
      "create-app",
      "routes-index",
      "types-index",
      "landing-page",
      "email-layout",
    ]) {
      expect(await render("hono", file, full)).toMatchSnapshot(file);
    }
  });
});

describe("frontend renderers", () => {
  const tanstack = (draft: Draft, file: string) => render("tanstack-router", file, draft, "tanstack-router");
  const astro = (draft: Draft, file: string) => render("astro", file, draft, "astro");

  test("env-example is null without a server", async () => {
    expect(await tanstack({ clients: ["tanstack-router"], server: "none" }, "env-example")).toBeNull();
    expect(await astro({ clients: ["astro"], server: "none" }, "env-example")).toBeNull();
  });

  test("env-example exposes the api url with a server", async () => {
    expect(
      await tanstack({ clients: ["tanstack-router"], server: "hono" }, "env-example"),
    ).toBe('VITE_API_BASE="http://localhost:3000"\n');
    expect(await astro({ clients: ["astro"], server: "hono" }, "env-example")).toBe(
      'PUBLIC_API_URL="http://localhost:3000"\n',
    );
  });

  test("package names differ between single and monorepo", async () => {
    const single = JSON.parse((await tanstack({ clients: ["tanstack-router"], server: "none" }, "package-json")) as string);
    const monorepo = JSON.parse((await tanstack({ clients: ["tanstack-router"], server: "hono" }, "package-json")) as string);
    expect(single.name).toBe("my-app");
    expect(monorepo.name).toBe("@my-app/private");

    const astroSingle = JSON.parse((await astro({ clients: ["astro"], server: "none" }, "package-json")) as string);
    const astroMonorepo = JSON.parse((await astro({ clients: ["astro"], server: "hono" }, "package-json")) as string);
    expect(astroSingle.name).toBe("my-app");
    expect(astroMonorepo.name).toBe("@my-app/public");
  });

  test("index-html carries the title without remote references", async () => {
    const html = (await tanstack({ clients: ["tanstack-router"], server: "none" }, "index-html")) as string;
    expect(html).toContain("<title>my-app</title>");
    expect(html).not.toContain("https://");
    expect(html).toContain('<html lang="en">');
    expect(html).not.toContain('class=""');
  });

  test("app-name emits a quoted constant", async () => {
    const source = (await tanstack({ clients: ["tanstack-router"], server: "none" }, "app-name")) as string;
    expect(source).toBe('export const APP_NAME = "my-app";\n');
  });

  test("frontend snapshots", async () => {
    const draft: Draft = { clients: ["astro", "tanstack-router"], server: "hono" };
    expect(await tanstack(draft, "package-json")).toMatchSnapshot("tanstack package-json");
    expect(await astro(draft, "package-json")).toMatchSnapshot("astro package-json");
    expect(await tanstack(draft, "env-example")).toMatchSnapshot("tanstack env-example");
    expect(await astro(draft, "env-example")).toMatchSnapshot("astro env-example");
    expect(await tanstack(draft, "index-html")).toMatchSnapshot("tanstack index-html");
    expect(await tanstack(draft, "app-name")).toMatchSnapshot("tanstack app-name");
  });
});

describe("readme and agents", () => {
  const monorepo = makeContext({
    clients: ["astro", "tanstack-router"],
    server: "hono",
    db: "postgres",
    auth: "better-auth",
  });
  const single = makeContext({ clients: ["astro"], server: "none" });

  test("readme has the required sections", () => {
    const readme = renderReadme(monorepo);
    for (const section of [
      "# my-app",
      "Generated locally by webkit.",
      "## Apps",
      "## Setup",
      "## API",
      "## Email",
      "## Ports",
      "## Local only",
    ]) {
      expect(readme).toContain(section);
    }
    expect(readme).toContain("http://localhost:3000/api/v1/docs");
    expect(readme).toContain("apps/api/.emails/");
    expect(readme).not.toContain("https://");
  });

  test("readme uses monorepo paths", () => {
    const readme = renderReadme(monorepo);
    expect(readme).toContain("`apps/public`");
    expect(readme).toContain("`apps/private`");
    expect(readme).toContain("`apps/api`");
    expect(readme).toContain("apps/api/.env.example");
  });

  test("readme uses root paths for a single app", () => {
    const readme = renderReadme(single);
    expect(readme).toContain("| astro | `.` | `my-app` | 4321 |");
    expect(readme).not.toContain("## API");
    expect(readme).not.toContain("## Email");
    expect(readme).not.toContain("https://");
  });

  test("agents guide describes the layout and features", () => {
    const agents = renderAgents(monorepo);
    expect(agents).toContain("# my-app — Agent Guide");
    expect(agents).toContain("This project is a monorepo.");
    expect(agents).toContain("Clients: astro, tanstack-router");
    expect(agents).toContain("Database: postgres");
    expect(agents).toContain("Auth: better-auth");
    expect(agents).toContain("Biome");
    expect(agents).not.toContain("https://");
  });
});

describe("renderer contract", () => {
  const hybrid: Draft = {
    clients: ["astro", "tanstack-router"],
    server: "hono",
    db: "postgres",
    auth: "better-auth",
  };
  const appIds = { astro: "astro", "tanstack-router": "tanstack-router", hono: "hono" } as const;

  for (const kit of ["astro", "tanstack-router", "hono"] as const) {
    test(`${kit} renderers follow the contract`, async () => {
      const kitDir = join(packagesDir, kit);
      const manifest = JSON.parse(
        await readFile(join(kitDir, "kit.manifest.json"), "utf8"),
      ) as { render: Record<string, string> };

      for (const [dest, modulePath] of Object.entries(manifest.render)) {
        expect(existsSync(join(kitDir, modulePath))).toBe(true);
        const mod = (await import(pathToFileURL(join(kitDir, modulePath)).href)) as {
          default: Renderer;
        };
        const input = makeInput(hybrid, await kitPackage(kit), appIds[kit]);
        const first = await mod.default(input);
        expect(first === null || typeof first === "string").toBe(true);

        if (typeof first === "string") {
          const second = await mod.default(input);
          expect(second).toBe(first);
        }

        if (dest.endsWith("package.json") && typeof first === "string") {
          expect(() => JSON.parse(first)).not.toThrow();
        }

        if (dest.endsWith(".env.example") && typeof first === "string") {
          expect(first).not.toContain("https://");
        }
      }
    });
  }
});
