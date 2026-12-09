# Webkit — Design Spec

**Status:** design approved in conversation; v1 is local-first
**Date:** 2026-12-06
**Repository:** `E:\dev\typescript\webkit`
**Binary:** `webkit`

> **Note (2026-12-08):** Generation internals were restructured to a create-better-t-stack-style
> template engine. The `packages/astro`, `packages/hono`, and `packages/tanstack-router` kits,
> their `kit.manifest.json` files, and `packages/*/render/` are gone; templates now live in
> `packages/template-generator/templates/` and the engine is defined in
> `docs/superpowers/specs/2026-12-08-template-generator-bts-engine-design.md`.
> The CLI behavior, option model, layout rules, local-only guarantee, and verify matrix below
> still apply. The manifest/renderer composition sections are historical.

---

## 1. Problem

The starter kits exist as separate repositories (`private-web-kit`, `ts-api-kit`). Starting a new project means cloning one or both, renaming packages, rewiring configs, and deleting whatever the project does not need. Every combination (frontend only, backend only, fullstack, monorepo) is manual work.

## 2. Goal

A personal CLI, `webkit`, that generates a runnable project from the kits:

- one command, then `bun install` and `bun run dev` work with **no hand-editing**;
- both **single-app** and **monorepo** output from the same source kits;
- a small, opinionated option menu — not better-t-stack's full matrix;
- every enabled combination is proven by a local verification script;
- **nothing reaches the network** except installing dependencies (see 4.1).

## 3. Success criteria

1. `bun link` in `apps/cli` makes `webkit` available globally on the machine.
2. `webkit create my-app --preset site` produces an Astro app that installs, checks and builds.
3. `webkit create my-app --preset api` produces a Hono API that installs, typechecks and builds, with a working `BETTER_AUTH_SECRET`-less path only when auth is `none`.
4. `webkit create my-app --preset hybrid` produces a monorepo with `apps/public`, `apps/private`, `apps/api`.
5. The eight-case verification matrix in section 11 passes locally via `bun run verify`.
6. A feature set to `none` leaves **no files, imports, dependencies, env vars or scripts** for that feature.
7. After one install, every generated case builds with the network disconnected (manual smoke test, section 11).

## 4. Non-goals for v1

- Publishing to npm or running via `bunx github:` (local `bun link` only).
- Native client (shown disabled as "coming soon").
- Next.js and TanStack Start (shown disabled).
- Express and Fastify (shown disabled).
- oRPC and tRPC (shown disabled).
- MySQL, MongoDB, SQLite/libSQL (shown disabled).
- Cloud database provisioning (shown disabled).
- Payments, addons, examples, deploy menus.
- Single-package fullstack (client + server in one package). Client + server is monorepo-only in v1; the single form is a later prototype.
- A shared `packages/shared` or API client package. Frontends receive an env var and a README fetch snippet only.
- JavaScript output.

### 4.1 Local-only guarantee (binding)

"Remote" means any network request made at build, dev, or run time: templates, fonts, CDN scripts, hosted databases, SMTP, telemetry, docs viewers, deploy configs, publish metadata. "Local" means `localhost`, files inside the project, or files inside the webkit checkout.

Network surfaces verified in the existing kits, and their local replacements:

| Surface                           | Today                                                                             | Local replacement                                                                                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Templates                         | —                                                                                 | CLI reads `packages/*` from its own checkout. No HTTP, no downloads, no telemetry.                                                                                            |
| Fonts                             | TanStack kit loads Inter from Google Fonts (`index.html` preconnect + stylesheet) | System font stack (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Remove the three font `<link>` tags and the Inter font token in `src/app.css`. |
| Database driver                   | `@neondatabase/serverless` + `drizzle-orm/neon-http` — hosted Neon over HTTP      | `pg` + `drizzle-orm/node-postgres` against `postgresql://postgres:postgres@localhost:5432/<slug>`. `NeonHttpDatabase` types become `NodePgDatabase`.                          |
| Email                             | `nodemailer` → Google SMTP with `GOOGLE_APP_USER` / `GOOGLE_APP_PASS`             | Render the existing react-email templates and write `.emails/<timestamp>-<to>.html`; log the action link to the console. No SMTP, no Google credentials, no `nodemailer`.     |
| API docs                          | `@scalar/hono-api-reference` loads the viewer from a CDN                          | Remove that package. `/api/v1/docs` renders a minimal local HTML page with inline CSS/JS that fetches `/api/v1/openapi.json` and lists the paths. No viewer package, no CDN.  |
| Astro telemetry                   | `astro` reports usage by default                                                  | `ASTRO_TELEMETRY_DISABLED=1` in the Astro app scripts via `cross-env`.                                                                                                        |
| Turborepo telemetry               | `turbo` reports usage by default                                                  | `TURBO_TELEMETRY_DISABLED=1` in root scripts via `cross-env`.                                                                                                                 |
| Vite+ telemetry / toolchain fetch | `vite-plus` may report or fetch toolchain pieces                                  | Verify the documented opt-out during implementation and set it in root scripts. If it cannot be disabled, drop `vite-plus` from v1.                                           |
| MCP config                        | `private-web-kit/opencode.json` declares remote MCP servers                       | Never copied. Neutralize/remove the file in the kit checkout.                                                                                                                 |
| Deploy configs                    | `render.yaml`, `netlify.toml`, `DEPLOY.md`                                        | Never copied.                                                                                                                                                                 |
| External links                    | Emails link to GitHub and `https://yourapp.com`; kit READMEs link to docs         | Generated output contains no `http(s)://` except localhost and the SVG XML namespace.                                                                                         |
| Publish path                      | npm / `bunx github:`                                                              | None in v1. Local `bun link` only.                                                                                                                                            |

**Boundary:** installing dependencies is the only approved network operation. `bun install` resolves from the configured registry and stores packages in `node_modules` / the Bun cache; everything after install runs offline. Fully offline installs (local registry or vendored packages) are out of scope for v1.

**Guard:** generated output is scanned for `https?://`; only `localhost`, `127.0.0.1`, `[::1]`, and `http://www.w3.org/2000/svg` are allowed. The scan also rejects `@neondatabase/serverless`, `nodemailer`, `@scalar/hono-api-reference`, `fonts.googleapis`, `fonts.gstatic`, `cdn.jsdelivr`, `telemetry`, and `bunx github`.

## 5. Decisions

| Topic            | Decision                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Source of truth  | One `webkit` monorepo; kits become `packages/*`                                                           |
| Composition      | `kit.manifest.json` per package + small typed renderers for files that must vary                          |
| Frontend clients | Multi-select: `astro`, `tanstack-router`, or `none`                                                       |
| Hybrid           | Astro + TanStack Router; monorepo by definition                                                           |
| Layout           | Derived, not asked: one app → single; two or more → monorepo                                              |
| Backend          | Hono only; `none` allowed unless clients are also `none`                                                  |
| Runtime          | `bun` or `node`; no `none`                                                                                |
| Language         | TypeScript only; selecting JavaScript prints the red message and continues as TypeScript                  |
| API              | REST (Hono + zod-openapi)                                                                                 |
| Database         | `none` or `postgres`; Drizzle with the local `pg` driver                                                  |
| DB setup         | `manual` only (`DATABASE_URL`); cloud providers removed because they are remote                           |
| Auth             | `none` or Better Auth; Better Auth requires a server and auto-enables Postgres                            |
| Email            | Local file + console transport; no SMTP credentials                                                       |
| Fonts            | System font stack; no Google Fonts, no font package                                                       |
| API docs         | Minimal local HTML page; no Scalar package, no CDN                                                        |
| Telemetry        | Disabled for Astro and Turborepo; Vite+ verified or dropped                                               |
| Monorepo tool    | `none`, `turborepo`, or `vite-plus`; task runner only, never a toolchain migration                        |
| Package manager  | `bun` (fixed)                                                                                             |
| Vite+            | Optional monorepo task runner (`vp run`); does not replace Astro/Hono dev/build or kit linters            |
| Install/git      | Off by default; `--install` and `--git` opt in                                                            |
| Distribution     | Local `bun link`; no publish path                                                                         |
| Remote resources | None — local templates/assets/docs, telemetry off; package install is the only network boundary (see 4.1) |

## 6. Option model

### 6.1 Dimensions

| Dimension                             | Enabled                            | Coming soon (visible, disabled)          | Hidden                                                                                                                      |
| ------------------------------------- | ---------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `clients` (multi)                     | `none`, `astro`, `tanstack-router` | `react-native`, `next`, `tanstack-start` | `react-router`, `nuxt`, `svelte`, `solid`, native styling variants                                                          |
| `server`                              | `none`, `hono`                     | `express`, `fastify`                     | `elysia`, `convex`, `self`                                                                                                  |
| `runtime`                             | `bun`, `node`                      | —                                        | `workers`, `none`                                                                                                           |
| `language`                            | `typescript`, `javascript`         | —                                        | —                                                                                                                           |
| `api`                                 | `rest`                             | `orpc`, `trpc`                           | —                                                                                                                           |
| `db`                                  | `none`, `postgres`                 | `mysql`, `mongodb`, `sqlite` (libSQL)    | —                                                                                                                           |
| `dbSetup`                             | `manual` (internal, not prompted)  | —                                        | `neon`, `supabase`, `turso`, `mongodb-atlas`, `docker`, `d1`, `prisma-postgres`, `planetscale` — all remote or out of scope |
| `auth`                                | `none`, `better-auth`              | —                                        | `clerk`                                                                                                                     |
| ORM                                   | `drizzle` (derived)                | —                                        | `prisma`, `mongoose`                                                                                                        |
| `monorepoTool`                        | `none`, `turborepo`, `vite-plus`   | —                                        | `nx`                                                                                                                        |
| Payments / addons / deploy / examples | —                                  | —                                        | all values                                                                                                                  |

Notes:

- `javascript` is displayed so the T3-style easter egg exists. Choosing it never produces JS.
- `monorepoTool` is only shown when the derived layout is `monorepo`.
- `dbSetup` is never prompted in v1; it is always `manual`. Cloud setup providers are excluded because they are remote services.
- `auth` is only shown when `server != none`.
- `db` is shown when `server != none`; it is forced to `none` when `server = none`.
- A "coming soon" entry is visible but not selectable. Selecting it via prompt prints the red message and re-prompts. Passing it via a flag exits with code 1 and the same message.

### 6.2 Derivation

```
appCount = clients.length + (server === "none" ? 0 : 1)
layout   = appCount >= 2 ? "monorepo" : "single"
```

App identity:

| Selection         | Directory (monorepo) | Directory (single) | Package name (monorepo) |
| ----------------- | -------------------- | ------------------ | ----------------------- |
| `astro`           | `apps/public`        | `.`                | `@<slug>/public`        |
| `tanstack-router` | `apps/private`       | `.`                | `@<slug>/private`       |
| `hono`            | `apps/api`           | `.`                | `@<slug>/api`           |

A single app's package name is `<slug>`.

### 6.3 Rules

| #   | Rule                                    | Result                                                             |
| --- | --------------------------------------- | ------------------------------------------------------------------ |
| 1   | `clients` empty **and** `server = none` | Error: "Pick at least one client or a server."                     |
| 2   | `clients = none`                        | `server = none` is disabled/forbidden                              |
| 3   | `server = none`                         | `db` and `auth` forced to `none` and hidden                        |
| 4   | `auth = better-auth`                    | `db` forced to `postgres`                                          |
| 5   | `db = none`                             | `auth` forced to `none`                                            |
| 6   | `appCount >= 2`                         | `layout = monorepo`; prompt for `monorepoTool`                     |
| 7   | `appCount = 1`                          | `layout = single`; no monorepo tool                                |
| 8   | `language = javascript` (prompt)        | Print red "Wrong answer, using TypeScript instead"; continue as TS |
| 9   | `language = js` (flag)                  | Same red message; continue as TS; exit 0                           |
| 10  | Coming-soon value (prompt)              | Print red "<Label> is coming soon."; re-prompt                     |
| 11  | Coming-soon value (flag)                | Print red message; exit 1                                          |
| 12  | Target directory not empty              | Refuse unless `--force`                                            |
| 13  | Invalid project name                    | Error: name must match `^[a-z0-9][a-z0-9-_]*$`                     |
| 14  | `--auth better-auth --db none` (flags)  | Rule 4 applies: auto-select Postgres, print a notice               |
| 15  | `--server none --db postgres` (flags)   | Rule 3 applies: force `db = none`, print a notice                  |

### 6.4 Presets

| Preset      | clients                    | server | db         | auth          | layout   |
| ----------- | -------------------------- | ------ | ---------- | ------------- | -------- |
| `site`      | `astro`                    | `none` | `none`     | `none`        | single   |
| `app`       | `tanstack-router`          | `none` | `none`     | `none`        | single   |
| `api`       | `none`                     | `hono` | `postgres` | `better-auth` | single   |
| `fullstack` | `tanstack-router`          | `hono` | `postgres` | `better-auth` | monorepo |
| `hybrid`    | `astro`, `tanstack-router` | `hono` | `postgres` | `better-auth` | monorepo |

Flags override preset values. Unspecified values prompt (interactive) or take defaults (see plan).

## 7. Source repository

```
webkit/
├─ package.json                 # private, workspaces: ["packages/*"]
├─ AGENTS.md
├─ README.md
├─ .gitignore
├─ packages/
│  ├─ cli/                      # bin: webkit
│  ├─ private-web-kit/          # TanStack Router dashboard
│  ├─ public-web-kit/           # new minimal Astro kit
│  └─ ts-api-kit/               # Hono API
└─ scripts/                     # local verification (no remote CI service)
```

- Each kit keeps its own tooling and configs (Biome for `ts-api-kit`; oxlint/oxfmt for the frontend kits).
- The root only orchestrates workspaces; it does not impose a shared lint config, tsconfig, or formatter.
- Kit AGENTS.md/README files are **not** copied into generated projects. The CLI renders project-level `README.md` and `AGENTS.md`.
- Source migration is **local-only**: copy `E:\dev\typescript\private-web-kit` and `E:\dev\typescript\ts-api-kit` into `packages/`. `E:\dev\typescript` is not a git repo; if history is wanted, `git init` each kit locally first and `git subtree add` from the local filesystem path. Never from a remote URL.

### CLI dependencies

Runtime: `@clack/prompts`, `picocolors`, `citty`, `tinyglobby`, `zod`.
Dev: `typescript`, `@types/bun`.
Tests: `bun:test`.
No Biome in the CLI; the repo uses oxlint/oxfmt where needed.

## 8. Generated output

### 8.1 Single app

```
<slug>/
├─ package.json            # project name, scripts, only surviving dependencies
├─ .env.example            # API only (or frontend + API when relevant)
├─ .gitignore
├─ README.md
├─ AGENTS.md
└─ ...kit files...
```

### 8.2 Monorepo

```
<slug>/
├─ package.json            # private, workspaces: ["apps/*"], selected task runner scripts
├─ .gitignore
├─ README.md
├─ AGENTS.md
├─ turbo.json              # only when monorepoTool = turborepo
├─ vite.config.ts          # only when monorepoTool = vite-plus
└─ apps/
   ├─ public/              # when astro selected
   ├─ private/             # when tanstack-router selected
   └─ api/                 # when hono selected
```

- Root scripts depend on `monorepoTool` and cover only the two tasks every app has (`dev`, `build`):
  - `none`: `bun run --filter '*' <script>`
  - `turborepo`: `cross-env TURBO_TELEMETRY_DISABLED=1 turbo run <script>`
  - `vite-plus`: `vp run <script>` with the verified telemetry opt-out
- Checks, lint and format stay inside each app with its own script names; the verify matrix calls them per app. The root does not pretend they are uniform.
- Astro app scripts always prefix `cross-env ASTRO_TELEMETRY_DISABLED=1`.
- No shared package, no root tsconfig, no root lint config.

### 8.3 Environment variables

| App      | Variable                                                               | Value                                                                             |
| -------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| TanStack | `VITE_API_BASE`                                                        | `http://localhost:3000` when a server exists                                      |
| Astro    | `PUBLIC_API_URL`                                                       | `http://localhost:3000` when a server exists                                      |
| API      | `PORT`, `NODE_ENV`, `LOG_LEVEL`, `CORS_ORIGINS`, `APP_URL`             | always                                                                            |
| API      | `DATABASE_URL`                                                         | only when `db = postgres`; `postgresql://postgres:postgres@localhost:5432/<slug>` |
| API      | `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_TRUSTED_ORIGINS` | only when `auth = better-auth`                                                    |

- `APP_URL` is the primary frontend origin used in email links: private `http://localhost:5173` when selected, else public `http://localhost:4321`, else `http://localhost:3000`.
- `CORS_ORIGINS` defaults to the selected frontend origins plus `http://localhost:3000`.
- `.env.example` is generated; no real `.env` with secrets is created.
- `GOOGLE_APP_USER`, `GOOGLE_APP_PASS`, and any hosted-database variables are never generated.

## 9. Composition

### 9.1 Manifest

`packages/<kit>/kit.manifest.json`:

```json
{
  "id": "ts-api-kit",
  "kind": "server",
  "files": [
    { "path": "src/index.ts" },
    { "path": "src/modules/auth/**", "when": { "auth": "better-auth" } },
    { "path": "drizzle.config.ts", "when": { "db": "postgres" } },
    { "path": "src/emails/**", "when": { "auth": "better-auth" } }
  ],
  "render": {
    "package.json": "./render/package-json.ts",
    ".env.example": "./render/env-example.ts"
  }
}
```

`FileRule`:

```ts
type Conditions = Record<string, string | boolean>;

type FileRule = {
  path: string; // glob relative to the package root
  when?: Conditions; // every condition must equal the context value
  unless?: Conditions; // none may equal the context value
  output?: string; // optional destination rename
};
```

`render` maps an output path to a module whose default export is `(ctx: RenderContext) => string`. Rendered files are not copied.

### 9.2 Render context

```ts
type RenderContext = {
  projectName: string; // display name, e.g. "my-app"
  slug: string; // package-safe name
  clients: ClientId[];
  server: "hono" | "none";
  runtime: "bun" | "node";
  db: "none" | "postgres";
  auth: "none" | "better-auth";
  layout: "single" | "monorepo";
  monorepoTool: "none" | "turborepo" | "vite-plus";
  appDir: string; // "." in single, "apps/public" etc. in monorepo
  pkgName: string;
  apiUrl: string; // "http://localhost:3000" when a server exists
  appUrl: string; // primary frontend origin used in email links
  apps: Array<{ id: string; dir: string; pkgName: string }>;
};
```

### 9.3 Pipeline

1. Resolve and validate options; collect notices.
2. Create a temp directory next to the target.
3. For each selected package: filter `files`, copy matches, run `render` entries into `appDir`.
4. Render root files (layout-dependent).
5. Write `.env.example`, `README.md`, `AGENTS.md`, `.gitignore`.
6. Move the temp directory to the target (refuse non-empty unless `--force`).
7. Optional `bun install`, optional `git init`.

### 9.4 Backend feature conditions (critical)

The API kit is the only kit whose wiring genuinely changes with features.

| Path                                                                                                                                               | Condition                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/index.ts`, `src/utils/*` (core, except `transporter.ts`), `src/middlewares/{favicon,not-found,on-error,pino-logger}.ts`                       | always                                                                                          |
| `src/config/env.ts`                                                                                                                                | rendered (`CORS_ORIGINS`, `APP_URL`; DB/auth vars only when present)                            |
| `src/utils/create-app.ts`                                                                                                                          | rendered (`setDb()` only with db)                                                               |
| `src/routes/index.ts`                                                                                                                              | rendered (auth route + OpenAPI merge only with auth; `/api/v1/docs` serves the local docs page) |
| `src/views/docs-page.ts`                                                                                                                           | always; minimal local HTML + inline JS fetching `/api/v1/openapi.json`                          |
| `src/views/landing-page.ts`                                                                                                                        | rendered (project title, local docs link)                                                       |
| `src/types/index.ts`                                                                                                                               | rendered (`db` only with db; `user`/`session` only with auth)                                   |
| `src/modules/example/example.api.ts`                                                                                                               | rendered (full CRUD when auth+db; minimal ping otherwise)                                       |
| `src/modules/example/{example.schema,example.service,example.validator}.ts`                                                                        | `when: { "auth": "better-auth" }`                                                               |
| `src/config/db.ts`, `src/middlewares/set-db.ts`, `drizzle.config.ts`, `drizzle/**`                                                                 | `when: { "db": "postgres" }`; `db.ts` uses `pg` + `drizzle-orm/node-postgres`                   |
| `src/config/auth.ts`, `src/middlewares/verify-auth.ts`, `src/modules/auth/**`, `src/utils/better-auth/**`, `src/emails/**`, `src/utils/seed-db.ts` | `when: { "auth": "better-auth" }` (auth implies db)                                             |
| `src/utils/transporter.ts`                                                                                                                         | never copied (replaced by the local file transport)                                             |
| `render.yaml`, `netlify.toml`, `DEPLOY.md`, `AGENTS.md`, `README.md`, `opencode.json`                                                              | never copied; the CLI renders project-level README/AGENTS                                       |

Source-kit pre-work (one-time, keeps the kit runnable and local):

- Replace `@neondatabase/serverless` + `drizzle-orm/neon-http` with `pg` + `drizzle-orm/node-postgres` in `src/config/db.ts`, `src/types/index.ts`, `src/modules/example/example.service.ts`, and `src/middlewares/set-db.ts`.
- Replace `nodemailer`/Google SMTP with a local sender that renders templates and writes `.emails/`; drop `GOOGLE_APP_*` from `src/config/env.ts` and `.env.example`.
- Replace the Scalar CDN viewer with `src/views/docs-page.ts` and delete `@scalar/hono-api-reference`.
- Replace email-template external links/placeholders with `APP_URL`-based locals.
- Introduce `CORS_ORIGINS` and `APP_URL` in `src/config/env.ts` and `src/utils/create-app.ts`, separate from `BETTER_AUTH_TRUSTED_ORIGINS` (which stays auth-only).

`package.json` (rendered):

- With auth: `better-auth`, `@node-rs/argon2`, `react`, `react-dom`, `react-email`, `@react-email/ui`, `@better-auth/cli`, `@types/react`, `@types/react-dom`.
- With db: `pg`, `@types/pg`, `drizzle-orm`, `drizzle-zod`, `drizzle-kit`, `drizzle-seed`.
- Always: `@hono/node-server`, `@hono/zod-openapi`, `@hono/zod-validator`, `hono`, `hono-pino`, `pino`, `pino-pretty`, `zod`, `typescript`, `tsc-alias`, `@types/node`, Biome.
- Removed everywhere: `@neondatabase/serverless`, `nodemailer`, `@types/nodemailer`, `@scalar/hono-api-reference`.
- Scripts: `db:*` only with db; `db:auth`, `email:*`, `db:seed` only with auth. `dev` per runtime; `build = tsc && tsc-alias` in both.
- runtime `bun`: `dev = bun run --watch --env-file=.env.development src/index.ts`.
- runtime `node`: `dev = node --watch --env-file=.env.development --import tsx src/index.ts`; add `tsx` to devDependencies.

## 10. CLI UX

```
webkit create [name] [flags]
```

Flags: `--clients`, `--server`, `--runtime`, `--lang`, `--api`, `--db`, `--auth`, `--monorepo-tool`, `--preset`, `--dry-run`, `--force`, `--yes`, `--install/--no-install`, `--git/--no-git`.

Prompt order: name → clients → server → runtime → language → api → db → auth → monorepo tool → summary → confirm.

Summary (before writing):

```
Project   my-app
Clients   astro, tanstack-router
Server    hono
Runtime   bun
Language  typescript
API       rest
Database  postgres (local)
Auth      better-auth
Layout    monorepo (vite-plus)
Apps      apps/public, apps/private, apps/api
Network   local only (install is the only registry call)
```

Messages:

- JavaScript: red `Wrong answer, using TypeScript instead`.
- Coming soon: red `<Label> is coming soon.`
- Both empty: red `Pick at least one client or a server.`

Exit codes: `0` success, `1` validation / coming-soon / user abort.

`--dry-run` prints the planned file list and writes nothing.

## 11. Testing and verification

### Unit tests (`apps/cli`)

- Option resolution table: every rule in 6.3, including `--lang js`, coming-soon flags, auth without db, both-empty.
- Manifest selection: `when`/`unless`/`output`, globs, nested paths.
- Root renderers: golden snapshots for single vs monorepo and each monorepo tool.
- Backend renderers: auth+db vs auth-none vs db-only vs neither; assert excluded files and dependency lists.
- `create`: integration test writes to a temp directory and asserts the tree; non-empty target without `--force` fails.
- Local-only guard: every generated case is scanned for `https?://`; only `localhost`, `127.0.0.1`, `[::1]`, and `http://www.w3.org/2000/svg` are allowed.
- Package guard: no generated `package.json` contains `@neondatabase/serverless`, `nodemailer`, `@scalar/hono-api-reference`, or `@fontsource`.
- Telemetry guard: Astro scripts contain `ASTRO_TELEMETRY_DISABLED=1`; Turborepo root scripts contain `TURBO_TELEMETRY_DISABLED=1`.
- Docs guard: `/api/v1/docs` source contains no `cdn.jsdelivr`, `unpkg`, or `esm.sh`.

### Manual offline smoke test

After one warm `bun install`, disconnect the network and run `bun run dev` + `bun run build` for `site`, `app`, and `api`. No case may fail or emit a fetch error. This catches telemetry and CDN leaks that static grep cannot.

### Verification matrix (local script, no remote CI service)

`bun run verify` executes the matrix on this machine:

Each case: `webkit create` (via `bun run apps/cli/src/index.ts`) → `bun install` → typecheck/check → build. No live database.

1. `site` (Astro single)
2. `app` (TanStack single)
3. `api` (Hono single, auth + Postgres)
4. Hono single, auth `none`, db `none`
5. Astro + Hono monorepo, Turborepo
6. TanStack + Hono monorepo, Vite+
7. Astro + TanStack + Hono hybrid, no task runner
8. TanStack + Hono monorepo, auth `none`, db `none`

## 12. Migration notes

- Migration is **local-only**: copy `E:\dev\typescript\private-web-kit` and `E:\dev\typescript\ts-api-kit` into `packages/`. `E:\dev\typescript` is not a git repo; if history matters, `git init` each kit locally first and `git subtree add` from the local filesystem path. Never from a remote URL.
- Remove nested `.git`, `node_modules`, and per-kit `bun.lock`; root lockfile owns installs.
- Each kit's `AGENTS.md` updated to describe life in the monorepo; generated projects get new files rendered by the CLI.
- Deploy files, `opencode.json`, and kit README/AGENTS are excluded from generated output entirely (see 4.1).
- Local-only pre-work on the source kits:
  - `private-web-kit`: remove Google Fonts links, switch `src/app.css` to the system stack, remove/neutralize `opencode.json`.
  - `public-web-kit`: build with system fonts, no external links, telemetry disabled.
  - `ts-api-kit`: `pg` instead of Neon; local email transport instead of Google SMTP; minimal local docs page; local email links; `CORS_ORIGINS`/`APP_URL`; delete `render.yaml`; strip the issue URL from `biome.jsonc`.
  - `turborepo` / `astro`: telemetry disabled in generated scripts.
  - `vite-plus`: verify telemetry opt-out; drop the option if none exists.

## 13. Risks

| Risk                                              | Mitigation                                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Manifest drift (file added, manifest not updated) | The local verify script renders and builds every case; required files fail the build                 |
| Astro kit is new                                  | Keep it minimal (pages, layout, blog collection); `astro check` + `astro build` in the verify matrix |
| `bun --filter` / `vp run` exact syntax            | Verify during implementation with `--help`; adjust root renderer                                     |
| Better Auth without Drizzle must be clean         | Auth implies Postgres; renderer tests assert no auth files when `none`                               |
| Node runtime scripts                              | `tsx` added only for `runtime = node`; one matrix case covers it                                     |
| Windows local use                                 | Use `node:path`; integration tests use `os.tmpdir()`                                                 |
| Remote reference slips into output                | Static guard + manual offline build (section 11)                                                     |
| `pg` driver rewrite breaks the API kit            | Convert the source kit first; typecheck and build it before writing any renderer                     |
| Vite+ cannot disable telemetry                    | Drop `vite-plus` from v1; `none` and `turborepo` remain                                              |

## 14. Future (not v1)

- Prototype single-package fullstack; if it wins, add a `single` layout for client + server.
- Expo/React Native kit.
- oRPC, then tRPC, with a shared typed client package.
- Local infrastructure helpers: a `docker compose` Postgres service and Mailpit for real email testing, both on localhost.
- Fully offline generation/install via a local registry or a vendored package cache.
- Deploy configs for monorepos (only if they target a local/self-hosted runtime).
- Turborepo/Vite+ as real toolchain (only if the task-runner option proves insufficient).
