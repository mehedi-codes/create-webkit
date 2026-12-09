# Webkit — Implementation Plan

**Spec:** `C:\Users\mehedi-etlimited\.opencode\plan\2026-12-06-webkit-design.md`
**Target repo:** `E:\dev\typescript\webkit`
**Date:** 2026-12-06
**Executor:** an engineer who has not seen this conversation. Every decision that cannot be inferred from the code is written here.
**Platform:** Windows, PowerShell 7 (`pwsh`), Bun 1.4.5, Node 20+.

> **Note (2026-12-08):** The generation internals were restructured after this plan was executed.
> The `packages/*` kits, `kit.manifest.json` rule engine, and `packages/*/render/` modules are
> gone. Generation now uses `@webkit/types` + `@webkit/template-generator` with templates under
> `packages/template-generator/templates/`, `generate()` (memfs VFS) and `writeTree()`. See
> `docs/superpowers/specs/2026-12-08-template-generator-bts-engine-design.md`. The task list below
> is historical; the non-negotiable rules, option model, layout rules, and Appendix C verify
> matrix still apply. Use `apps/cli/test/generator.test.ts` where this plan says
> `manifest.test.ts`.

---

## 0. Non-negotiable rules

1. **Local-only.** No remote templates, fonts, CDN scripts, hosted databases, SMTP, telemetry, deploy configs, or publish metadata. The only network operation is `bun install` resolving packages from the registry. Everything after install runs offline.
2. **TypeScript only.** `javascript` exists only to print `Wrong answer, using TypeScript instead` and continue as TS.
3. **No client + server single-app.** One app → single; two or more → monorepo. The single-fullstack shape is not built in v1.
4. **Feature removal is total.** `db=none` or `auth=none` must leave no files, imports, env vars, dependencies, or scripts for that feature.
5. **Every enabled case builds.** The ten-case matrix in Appendix C must pass on this machine.
6. **TDD.** For each task, write the failing test first when the task has a testable unit. Commit after each task.
7. **Windows-safe.** Use `node:path`, `node:fs`, `os.tmpdir()`; never hard-code `/`.

---

## 1. Target source tree

```
webkit/
├─ package.json                  # private, workspaces: ["packages/*"]
├─ .gitignore
├─ README.md
├─ AGENTS.md
├─ scripts/
│  └─ verify.ts                  # local matrix; no CI service
├─ packages/
│  ├─ cli/
│  │  ├─ package.json            # name: webkit; bin: webkit
│  │  ├─ tsconfig.json
│  │  ├─ src/
│  │  │  ├─ index.ts             # shebang + runMain
│  │  │  ├─ cli.ts               # citty commands
│  │  │  ├─ types.ts
│  │  │  ├─ errors.ts
│  │  │  ├─ options.ts
│  │  │  ├─ presets.ts
│  │  │  ├─ resolve.ts
│  │  │  ├─ slug.ts
│  │  │  ├─ messages.ts
│  │  │  ├─ prompts.ts
│  │  │  ├─ manifest.ts
│  │  │  ├─ compose.ts
│  │  │  ├─ create.ts
│  │  │  ├─ fs.ts
│  │  │  ├─ guard.ts
│  │  │  ├─ root.ts
│  │  │  └─ render/
│  │  │     ├─ package-json.ts
│  │  │     └─ readme.ts
│  │  └─ test/
│  │     ├─ options.test.ts
│  │     ├─ resolve.test.ts
│  │     ├─ manifest.test.ts
│  │     ├─ render.test.ts
│  │     ├─ compose.test.ts
│  │     ├─ create.test.ts
│  │     ├─ guard.test.ts
│  │     ├─ cli.test.ts
│  │     └─ fixtures/
│  ├─ tanstack-router/
│  │  ├─ kit.manifest.json
│  │  ├─ render/
│  │  │  ├─ package-json.ts
│  │  │  ├─ env-example.ts
│  │  │  ├─ index-html.ts
│  │  │  └─ app-name.ts
│  │  └─ ...existing kit...
│  ├─ astro/            # new Astro kit
│  │  ├─ kit.manifest.json
│  │  ├─ render/
│  │  │  ├─ package-json.ts
│  │  │  └─ env-example.ts
│  │  └─ ...Astro files...
│  └─ hono/
│     ├─ kit.manifest.json
│     ├─ render/
│     │  ├─ package-json.ts
│     │  ├─ env-example.ts
│     │  ├─ env.ts
│     │  ├─ create-app.ts
│     │  ├─ routes-index.ts
│     │  ├─ types-index.ts
│     │  ├─ landing-page.ts
│     │  └─ email-layout.ts
│     └─ ...existing kit...
```

---

## 2. Milestones

| Milestone | Outcome                                   | Exit check                                            |
| --------- | ----------------------------------------- | ----------------------------------------------------- |
| M0        | Monorepo + CLI skeleton linked            | `webkit --help` runs from another directory           |
| M1        | Existing kits are local-only and runnable | each kit typechecks/builds; no remote surface remains |
| M2        | `astro` exists                            | `bun run check` + `bun run build` pass                |
| M3        | Option model + rules                      | `bun test` green for options/resolve                  |
| M4        | Manifests + file selection                | coverage test green for all three kits                |
| M5        | Renderers                                 | snapshot tests green; feature removal asserted        |
| M6        | Root renderers + composition              | `planProject` produces correct trees for five presets |
| M7        | CLI UX + create pipeline                  | spawn tests green; dry-run writes nothing             |
| M8        | Guard + verify matrix                     | 10/10 cases build locally                             |
| M9        | Local workflow                            | `bun link` + `webkit create` works end to end         |

---

# M0 — Bootstrap the monorepo

## Task 0.1 — Create the repo and copy the kits locally

**Why:** the CLI reads templates from `packages/*`; the kits must live there before anything else.

**Files:**

- `webkit/package.json`
- `webkit/.gitignore`
- `webkit/packages/tanstack-router/**`
- `webkit/packages/hono/**`

**Steps (pwsh):**

```pwsh
New-Item -ItemType Directory -Force E:\dev\typescript\webkit\packages | Out-Null
robocopy E:\dev\typescript\tanstack-router E:\dev\typescript\webkit\packages\tanstack-router /E /XD node_modules .git /XF bun.lock
robocopy E:\dev\typescript\hono E:\dev\typescript\webkit\packages\hono /E /XD node_modules .git /XF bun.lock
```

Robocopy exit codes 0–7 are success. Do not copy `.git`, `node_modules`, or `bun.lock`.

Write `webkit/package.json`:

```json
{
  "name": "webkit-monorepo",
  "private": true,
  "type": "module",
  "workspaces": ["packages/*"],
  "scripts": {
    "test": "cd apps/cli && bun test",
    "typecheck": "tsc -p tsconfig.json",
    "verify": "bun scripts/verify.ts",
    "link": "cd apps/cli && bun link",
    "webkit": "bun apps/cli/src/index.ts"
  }
}
```

Write `webkit/tsconfig.json` so the CLI and every kit renderer are typechecked together (renderers are never copied into generated projects, so they cannot live in a kit `tsconfig`):

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "Preserve",
    "moduleResolution": "Bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["bun"]
  },
  "include": ["apps/cli/src", "apps/cli/test", "packages/*/render"]
}
```

Write `webkit/.gitignore`:

```
node_modules/
dist/
.astro/
.output/
generated/
*.tsbuildinfo
.env
.env.*
!.env.example
.emails/
```

**Verify:**

```pwsh
cd E:\dev\typescript\webkit
git init
bun install
Test-Path packages\tanstack-router\package.json
Test-Path packages\hono\package.json
```

**Commit:** `chore: bootstrap webkit monorepo with local kit copies`

## Task 0.2 — CLI package skeleton

**Files:**

- `apps/cli/package.json`
- `apps/cli/tsconfig.json`
- `apps/cli/src/index.ts`
- `apps/cli/src/cli.ts`

**Steps:**

```pwsh
cd E:\dev\typescript\webkit\packages\cli
bun init -y
bun add @clack/prompts citty picocolors tinyglobby zod
bun add -d typescript @types/bun
```

Do not accept `bun init` prompts that create a `src/index.ts` with unrelated content; overwrite it.

`apps/cli/package.json` must contain:

```json
{
  "name": "webkit",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "bin": { "webkit": "./src/index.ts" },
  "scripts": {
    "test": "bun test",
    "typecheck": "tsc --noEmit"
  }
}
```

Keep the dependency versions `bun add` wrote.

`apps/cli/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "Preserve",
    "moduleResolution": "Bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["bun"]
  },
  "include": ["src", "test"]
}
```

`apps/cli/src/index.ts`:

```ts
#!/usr/bin/env bun
import { runMain } from "citty";

import { main } from "./cli.js";

if (import.meta.main) {
  await runMain(main);
}
```

`apps/cli/src/cli.ts` (stub for now):

```ts
import { defineCommand } from "citty";

export const main = defineCommand({
  meta: { name: "webkit", description: "Local project generator for the webkit kits" },
  subCommands: {
    create: defineCommand({
      meta: { name: "create", description: "Create a project from the kits" },
      args: {
        name: { type: "positional", required: false },
        preset: { type: "string" },
      },
      run({ args }) {
        console.log("create stub", args);
      },
    }),
  },
});
```

**Verify:**

```pwsh
cd E:\dev\typescript\webkit
bun apps/cli/src/index.ts --help
bun apps/cli/src/index.ts create demo --preset site
```

**Commit:** `chore(cli): add installable webkit skeleton`

## Task 0.3 — `bun link` smoke test (spike S2)

**Purpose:** prove the bin runs globally and that templates resolve from the real repo path, not a symlink target.

**Steps:**

```pwsh
cd E:\dev\typescript\webkit\packages\cli
bun link
cd C:\Users\mehedi-etlimited\AppData\Local\Temp
webkit --help
webkit create demo --preset site
```

Expected: help and the stub message run from outside the repo.

If `webkit` is not found: inspect `bun pm bin -g` and the generated shim. If the shim cannot execute a `.ts` bin on Windows, add `apps/cli/bin/webkit.js`:

```js
#!/usr/bin/env bun
import("../src/index.ts");
```

and point `bin` at `./bin/webkit.js`. Keep the `.ts` entry for direct Bun use.

If templates resolve to the wrong directory, compute the repo root with `realpathSync`:

```ts
import { realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const cliDir = dirname(fileURLToPath(import.meta.url)); // apps/cli/src
export const packagesDir = resolve(realpathSync(cliDir), "../.."); // packages
```

**Commit:** `chore(cli): verify global bun link`

---

# M1 — Make the existing kits local-only

## Task 1.1 — Remove Google Fonts from `tanstack-router`

**Files:**

- `packages/tanstack-router/index.html`
- `packages/tanstack-router/src/app.css`
- add `packages/tanstack-router/public/favicon.svg`
- add `packages/tanstack-router/src/config/app.ts`
- `packages/tanstack-router/src/components/app-sidebar.tsx`
- delete `packages/tanstack-router/opencode.json`
- delete `packages/tanstack-router/netlify.toml`

**Steps:**

1. In `index.html`, delete these three lines:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap"
  rel="stylesheet"
/>
```

2. In `src/app.css`, replace:

```css
font-family: "Inter", ui-sans-serif, system-ui, sans-serif;
```

with:

```css
font-family:
  ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue",
  Arial, sans-serif;
```

3. `index.html` references `/favicon.svg` but `public/` is empty. Add `public/favicon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="20" fill="#171717" />
  <text x="50" y="68" font-size="56" text-anchor="middle" fill="#fafafa">W</text>
</svg>
```

4. Add `src/config/app.ts` so the app name lives in one place:

```ts
export const APP_NAME = "Private Web Kit";
```

5. In `src/components/app-sidebar.tsx`, import the constant and use it in place of the hard-coded label:

```tsx
import { APP_NAME } from "@/config/app";
// ...
<span className="font-semibold tracking-tight text-black">{APP_NAME}</span>;
```

6. Delete `opencode.json` and `netlify.toml`. They point at remote services and are not part of a local kit.

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\tanstack-router
bun install
bun run build
Select-String -Path index.html,src\app.css,src\components\app-sidebar.tsx -Pattern 'fonts\.|Inter' -SimpleMatch
```

Expected: build passes; the search returns nothing (or only unrelated text).

**Commit:** `fix(tanstack-router): use local system fonts and drop remote config`

## Task 1.2 — Replace Neon with local Postgres in `hono`

**Files:**

- `packages/hono/package.json`
- `packages/hono/src/config/db.ts`
- `packages/hono/src/types/index.ts`
- `packages/hono/src/modules/example/example.service.ts`
- `packages/hono/.env.example`

**Steps:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun remove @neondatabase/serverless
bun add pg
bun add -d @types/pg
```

`src/config/db.ts` becomes:

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { env } from "./env.js";

export const pool = new Pool({ connectionString: env.DATABASE_URL });
export const db = drizzle({ client: pool });
```

`src/types/index.ts`: change the import and type:

```ts
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
// ...
db: NodePgDatabase;
```

`src/modules/example/example.service.ts`: change the import and parameter:

```ts
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
// ...
export const postServices = (db: NodePgDatabase, userId: string) => ({
```

`.env.example`: change the database value to a local one:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/hono?sslmode=disable"
```

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun run type-check
bun run build
Select-String -Path package.json,src\**\*.ts -Pattern 'neon' -SimpleMatch
```

Expected: typecheck/build pass; no Neon references.

**Commit:** `fix(hono): use local postgres via pg instead of neon`

## Task 1.3 — Replace Google SMTP with a local file transport

**Files:**

- add `packages/hono/src/utils/mailer.ts`
- replace `packages/hono/src/utils/transporter.ts` (delete it)
- `packages/hono/src/utils/better-auth/email.ts`
- `packages/hono/src/config/env.ts`
- `packages/hono/.env.example`
- `packages/hono/.gitignore`

**Steps:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun remove nodemailer @types/nodemailer
```

`src/utils/mailer.ts`:

```ts
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

type Email = {
  from?: string;
  to: string;
  subject: string;
  html: string;
  text: string;
};

const safe = (value: string) => value.replace(/[^a-z0-9@.-]+/gi, "_");

export const deliverEmail = async ({ from, to, subject, html, text }: Email) => {
  const dir = join(process.cwd(), ".emails");
  await mkdir(dir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = join(dir, `${stamp}-${safe(to)}.html`);
  await writeFile(file, html, "utf8");

  console.log(`\n[email] from: ${from ?? "local"}`);
  console.log(`[email] ${subject} -> ${to}`);
  console.log(`[email] saved: ${file}`);
  console.log(`[email] ${text}\n`);
};
```

In `src/utils/better-auth/email.ts`:

- Remove the `transporter` import and add `import { env } from "@/config/env.js";` plus `import { deliverEmail } from "../mailer.js";`.
- Replace every `transporter.sendMail({...})` (both `void` and `await` forms) with `await deliverEmail({...})`.
- Drop `from: "Typescript API Kit"` from each call and pass `from: env.APP_NAME` instead.
- Change the welcome subject to `` `Welcome to ${env.APP_NAME}!` ``.

The four call sites use the same fields: `from`, `to`, `subject`, `html`, `text`.

Remove `GOOGLE_APP_PASS` and `GOOGLE_APP_USER` from `src/config/env.ts` and from `.env.example` (delete the whole Email section).

Append `.emails/` to `.gitignore`.

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun run type-check
bun run build
Select-String -Path package.json,src\**\*.ts -Pattern 'nodemailer|GOOGLE_APP|gmail' -SimpleMatch
```

Then run a one-off check that no socket is opened:

```pwsh
bun -e "import { deliverEmail } from './src/utils/mailer.ts'; await deliverEmail({ to: 'local@example.com', subject: 'test', html: '<p>hi</p>', text: 'hi' });"
Test-Path .emails
```

Expected: a file in `.emails/`; no SMTP output.

**Commit:** `fix(hono): write auth emails locally instead of google smtp`

## Task 1.4 — Replace the Scalar CDN docs page with a local page

**Files:**

- add `packages/hono/src/views/docs-page.ts`
- `packages/hono/src/routes/index.ts`
- `packages/hono/package.json`

**Steps:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun remove @scalar/hono-api-reference
```

`src/views/docs-page.ts` exports a single HTML string. It must contain no external URL. Use inline CSS and a small inline script:

```ts
export const docsPage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>API Reference</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; padding: 2rem; background: #fafafa; color: #171717; }
    main { max-width: 56rem; margin: 0 auto; }
    code { background: #eee; padding: .1rem .3rem; border-radius: .25rem; }
    .row { padding: .6rem 0; border-bottom: 1px solid #e5e5e5; }
    .method { display: inline-block; min-width: 4.5rem; font-weight: 700; }
  </style>
</head>
<body>
  <main>
    <h1>API Reference</h1>
    <p>Spec: <a href="/api/v1/openapi.json">/api/v1/openapi.json</a></p>
    <div id="paths">Loading local spec...</div>
  </main>
  <script>
    fetch("/api/v1/openapi.json")
      .then((response) => response.json())
      .then((spec) => {
        const root = document.getElementById("paths");
        root.textContent = "";
        for (const [path, methods] of Object.entries(spec.paths ?? {})) {
          for (const [method, operation] of Object.entries(methods)) {
            const row = document.createElement("div");
            row.className = "row";
            const verb = document.createElement("span");
            verb.className = "method";
            verb.textContent = method.toUpperCase();
            const name = document.createElement("code");
            name.textContent = path;
            row.append(verb, name);
            if (operation && operation.summary) {
              row.append(document.createTextNode(" — " + operation.summary));
            }
            root.appendChild(row);
          }
        }
      })
      .catch(() => {
        document.getElementById("paths").textContent = "Open /api/v1/openapi.json directly.";
      });
  </script>
</body>
</html>`;
```

`src/routes/index.ts`:

- remove `import { Scalar } from "@scalar/hono-api-reference";`
- import `{ docsPage } from "@/views/docs-page.js";`
- replace the Scalar route with:

```ts
.get("/api/v1/docs", (c) => c.html(docsPage))
```

- keep the OpenAPI JSON route unchanged.

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun run type-check
bun run build
Select-String -Path src\**\*.ts -Pattern 'scalar|cdn.jsdelivr|unpkg' -SimpleMatch
```

Expected: no matches.

**Commit:** `fix(hono): serve a local api docs page without a cdn`

## Task 1.5 — Add `CORS_ORIGINS` and `APP_URL`, remove deploy files

**Files:**

- `packages/hono/src/config/env.ts`
- `packages/hono/src/utils/create-app.ts`
- `packages/hono/.env.example`
- delete `packages/hono/render.yaml`
- delete `packages/hono/DEPLOY.md`
- `packages/hono/biome.jsonc`

**Steps:**

`src/config/env.ts` adds:

```ts
APP_NAME: z.string().default("Typescript API Kit"),
APP_URL: z.url().default("http://localhost:3000"),
CORS_ORIGINS: z.string().default(""),
```

Keep `BETTER_AUTH_TRUSTED_ORIGINS` for Better Auth only.

`src/utils/create-app.ts` changes the CORS block to:

```ts
const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use("*", cors({ origin: corsOrigins.length > 0 ? corsOrigins : "*" }));
```

Remove the `trustedOrigins` variable that read `BETTER_AUTH_TRUSTED_ORIGINS`.

`.env.example` adds:

```
APP_NAME="Typescript API Kit"
APP_URL="http://localhost:3000"
CORS_ORIGINS="http://localhost:3000"
```

Delete `render.yaml` and `DEPLOY.md`.

In `biome.jsonc`, remove **both** GitHub issue URLs (comments only, rules unchanged):

- Line ~50: change `"noDelete": "off", // disabled due to https://github.com/biomejs/biome/issues/4093`
  to `"noDelete": "off", // disabled due to an upstream biome bug`
- Line ~71: change `// disabled due to https://github.com/biomejs/biome/issues/8450`
  to `// disabled due to an upstream biome bug`

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun run type-check
bun run build
Select-String -Path . -Pattern 'https?://' -Recurse -Include *.ts,*.json,*.jsonc,*.md,*.yaml
```

Expected: only `http://localhost` values remain. (The SVG namespace in `favicon.ts` is the one allowed non-local value.)

**Commit:** `fix(hono): separate cors origins from auth and drop deploy config`

## Task 1.6 — Fix email template links and preview props

**Files:**

- `packages/hono/src/emails/layout.tsx`
- `packages/hono/src/emails/reset-password.tsx`
- `packages/hono/src/emails/verify-email.tsx`

**Steps:**

1. In `layout.tsx`, replace the footer `<Link href="https://github.com">` with plain text:

```tsx
<Text className="text-[12px] text-[#6e6e73] m-0">Typescript API Kit</Text>
```

Then remove `Link` from the `react-email` import list, since it is now unused.

2. In `reset-password.tsx` and `verify-email.tsx`, change the `PreviewProps` link to a local value:

```ts
link: "http://localhost:3000/reset-password?token=abc123xyz789",
```

and

```ts
link: "http://localhost:3000/verify-email?token=abc123xyz789",
```

3. Leave the runtime `link` prop alone; Better Auth passes a local URL derived from `BETTER_AUTH_URL`.

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun run type-check
Select-String -Path src\emails\* -Pattern 'https?://' -SimpleMatch
```

Expected: only `http://localhost` matches.

**Commit:** `fix(hono): remove external links from email templates`

## Task 1.7 — Add the feature-free example route variant

**Why:** when `auth=none`, the full CRUD route imports `verifyAuth`, `postServices`, and the DB schema, all of which are absent. A second real route file keeps the generated source typechecked and avoids embedding the CRUD body in a renderer.

**Files:**

- add `packages/hono/src/modules/example/example.api.minimal.ts`

```ts
// [EXAMPLE] Feature-free version: no auth, no database.
import { createHono } from "@/utils/create-hono.js";

export const exampleRoutes = createHono().get("/", (c) =>
  c.json({ data: null, message: "Hello from the API", success: true }),
);
```

This file is copied to `src/modules/example/example.api.ts` only when `auth=none` (manifest rule in Task 4.3). It must not import `verifyAuth`, `postServices`, or any `*.service.ts`.

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\hono
bun run type-check
```

**Commit:** `feat(hono): add a minimal example route for feature-free builds`

## Task 1.8 — Purge every remaining remote pointer from the kit sources

**Why:** the guard only inspects _generated_ output, but the user rule is broader — nothing in the pipeline may point off-machine. This task removes the stragglers so the source kits themselves are clean.

**Files:**

- delete `packages/tanstack-router/README.md`
- delete `packages/hono/README.md`
- delete `packages/tanstack-router/opencode.json` (already deleted in Task 1.1; assert gone)
- delete `packages/tanstack-router/netlify.toml` (already deleted in Task 1.1; assert gone)
- delete `packages/hono/render.yaml`, `packages/hono/DEPLOY.md` (already deleted in Task 1.5; assert gone)
- `packages/hono/biome.jsonc` (both GitHub issue URLs removed in Task 1.5; assert gone)

**Steps:**

1. Delete both kit `README.md` files. They contain third-party links (vite/oxc/react docs, shields.io badges, `neon.tech`) and the API README still instructs users to create a **Neon** database, which is no longer true. The CLI renders a fresh local-only README for every generated project, so the kit copy is dead weight and a rule violation.
2. Confirm the other remote-bearing files are gone (`opencode.json` carried `"url": "https://mcp.better-auth.com/mcp"`).

**Verify (repo-wide, both kits):**

```pwsh
cd E:\dev\typescript\webkit
Get-ChildItem packages -Recurse -File -Exclude *.lock |
  Where-Object { $_.FullName -notmatch 'node_modules|\\\.git\\' } |
  Select-String -Pattern 'https?://' |
  Where-Object { $_.Line -notmatch 'http://localhost|w3\.org/2000/svg' } |
  ForEach-Object { $_.Path + ':' + $_.LineNumber + ': ' + $_.Line.Trim() }
```

Expected: **no output**. Every remaining `http(s)://` in `packages/` is either `http://localhost:...` or the SVG namespace.

**Commit:** `chore(kits): remove remaining remote references from kit sources`

---

# M2 — Build `astro` (Astro)

Do **not** run `bun create astro` — that downloads a template. Create the files by hand and install packages with `bun add`, which is the approved registry call.

## Task 2.1 — Scaffold the Astro package

**Files:**

- `packages/astro/package.json`
- `packages/astro/astro.config.mjs`
- `packages/astro/tsconfig.json`
- `packages/astro/.gitignore`
- `packages/astro/public/favicon.svg`
- `packages/astro/src/styles/global.css`
- `packages/astro/src/layouts/BaseLayout.astro`

**Steps:**

```pwsh
New-Item -ItemType Directory -Force E:\dev\typescript\webkit\packages\astro | Out-Null
cd E:\dev\typescript\webkit\packages\astro
```

Write `package.json`:

```json
{
  "name": "astro",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "cross-env ASTRO_TELEMETRY_DISABLED=1 astro dev",
    "build": "cross-env ASTRO_TELEMETRY_DISABLED=1 astro build",
    "check": "cross-env ASTRO_TELEMETRY_DISABLED=1 astro check",
    "preview": "cross-env ASTRO_TELEMETRY_DISABLED=1 astro preview"
  }
}
```

Then:

```pwsh
bun add astro
bun add -d @astrojs/check cross-env typescript
```

`astro.config.mjs`:

```js
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "http://localhost:4321",
  server: { port: 4321 },
});
```

`tsconfig.json`:

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

`.gitignore`:

```
node_modules/
dist/
.astro/
.env
.env.*
!.env.example
```

`public/favicon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <text y=".9em" font-size="90">🌐</text>
</svg>
```

`src/styles/global.css`:

```css
:root {
  color-scheme: light dark;
  --bg: #fafafa;
  --fg: #171717;
  --muted: #6b7280;
  --border: #e5e5e5;
  --accent: #6b21a8;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #09090b;
    --fg: #fafafa;
    --muted: #a1a1aa;
    --border: #27272a;
    --accent: #c084fc;
  }
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--fg);
  font-family:
    ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6;
}

a {
  color: var(--accent);
}

header,
main,
footer {
  max-width: 48rem;
  margin: 0 auto;
  padding: 0 1.25rem;
}

header {
  padding-top: 1.5rem;
}

nav {
  display: flex;
  gap: 1rem;
  border-bottom: 1px solid var(--border);
  padding-bottom: 1rem;
}

main {
  padding-top: 2rem;
  padding-bottom: 3rem;
}

footer {
  border-top: 1px solid var(--border);
  padding-top: 1rem;
  padding-bottom: 2rem;
  color: var(--muted);
  font-size: 0.875rem;
}

code {
  background: var(--border);
  padding: 0.1rem 0.3rem;
  border-radius: 0.25rem;
}
```

`src/layouts/BaseLayout.astro`:

```astro
---
import "../styles/global.css";

type Props = {
  title?: string;
  description?: string;
};

const {
  title = "Public Web Kit",
  description = "A minimal local Astro site.",
} = Astro.props;
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content={description} />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <title>{title}</title>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/about">About</a>
        <a href="/blog">Blog</a>
      </nav>
    </header>
    <main>
      <slot />
    </main>
    <footer>
      <p>Built with Astro. Everything runs locally.</p>
    </footer>
  </body>
</html>
```

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\astro
bun run build
```

**Commit:** `feat(astro): scaffold a minimal local astro site`

## Task 2.2 — Add pages

**Files:**

- `src/pages/index.astro`
- `src/pages/about.astro`

`src/pages/index.astro`:

```astro
---
import BaseLayout from "../layouts/BaseLayout.astro";
---

<BaseLayout title="Home" description="A minimal local Astro site.">
  <h1>Public Web Kit</h1>
  <p>
    A minimal, content-first Astro site. No remote fonts, CDNs, or services.
  </p>
  <p>
    Read the <a href="/blog">blog</a> or the <a href="/about">about page</a>.
  </p>
</BaseLayout>
```

`src/pages/about.astro`:

```astro
---
import BaseLayout from "../layouts/BaseLayout.astro";
---

<BaseLayout title="About" description="About this site.">
  <h1>About</h1>
  <p>
    This site is intentionally small: a layout, two pages, and a local blog collection.
    Replace these pages with your own content.
  </p>
</BaseLayout>
```

**Commit:** `feat(astro): add home and about pages`

## Task 2.3 — Add the local blog collection

**Files:**

- `src/content.config.ts`
- `src/content/blog/hello-world.md`
- `src/pages/blog/index.astro`
- `src/pages/blog/[...slug].astro`

`src/content.config.ts`:

```ts
import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
  }),
});

export const collections = { blog };
```

`src/content/blog/hello-world.md`:

```md
---
title: Hello, local world
date: 2026-12-06
description: The first post in the local blog collection.
---

This post lives in `src/content/blog` and is loaded by Astro's content layer. No network is involved.

Add another Markdown file to publish another post.
```

`src/pages/blog/index.astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";

const posts = (await getCollection("blog")).sort(
  (a, b) => b.data.date.getTime() - a.data.date.getTime(),
);
---

<BaseLayout title="Blog" description="Posts from the local blog collection.">
  <h1>Blog</h1>
  <ul>
    {
      posts.map((post) => (
        <li>
          <a href={`/blog/${post.id}`}>{post.data.title}</a>
          <span> — {post.data.date.toISOString().slice(0, 10)}</span>
        </li>
      ))
    }
  </ul>
</BaseLayout>
```

`src/pages/blog/[...slug].astro`:

```astro
---
import { getCollection, render } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";

export async function getStaticPaths() {
  const posts = await getCollection("blog");
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

const { post } = Astro.props;
const { Content } = await render(post);
---

<BaseLayout title={post.data.title} description={post.data.description}>
  <article>
    <h1>{post.data.title}</h1>
    <p><small>{post.data.date.toISOString().slice(0, 10)}</small></p>
    <Content />
  </article>
</BaseLayout>
```

**Verify:**

```pwsh
cd E:\dev\typescript\webkit\packages\astro
bun run check
bun run build
Select-String -Path src\**\* -Pattern 'https?://' -SimpleMatch
```

Expected: check and build pass; only the SVG namespace (and no other remote URL) appears.

**Commit:** `feat(astro): add a local markdown blog collection`

---

# M3 — CLI option model and rules

## Task 3.1 — Types and errors

**Files:**

- `apps/cli/src/types.ts`
- `apps/cli/src/errors.ts`

`types.ts`:

```ts
export type ClientId = "astro" | "tanstack-router";
export type ServerId = "hono" | "none";
export type RuntimeId = "bun" | "node";
export type DbId = "none" | "postgres";
export type AuthId = "none" | "better-auth";
export type ApiId = "rest";
export type Layout = "single" | "monorepo";
export type MonorepoTool = "none" | "turborepo" | "vite-plus";

export type Selection = {
  name: string;
  slug: string;
  clients: ClientId[];
  server: ServerId;
  runtime: RuntimeId;
  language: "typescript";
  api: ApiId;
  db: DbId;
  auth: AuthId;
  layout: Layout;
  monorepoTool: MonorepoTool;
};

export type AppSpec = {
  id: ClientId | "hono";
  dir: string;
  pkgName: string;
  port: number;
};

export type RenderContext = Selection & {
  projectName: string;
  apps: AppSpec[];
  apiUrl: string;
  appUrl: string;
  origins: string[];
};

export type PackageJson = {
  name?: string;
  version?: string;
  private?: boolean;
  type?: string;
  engines?: Record<string, string>;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [key: string]: unknown;
};

export type Conditions = Record<string, string | boolean>;

export type FileRule = {
  path: string;
  when?: Conditions;
  unless?: Conditions;
  output?: string;
};

export type Manifest = {
  id: string;
  kind: "client" | "server";
  files: FileRule[];
  render?: Record<string, string>;
};

export type RenderInput = {
  ctx: RenderContext;
  app: AppSpec;
  pkg: PackageJson;
  helpers: RenderHelpers;
};

export type RenderHelpers = {
  basePackageJson: (input: RenderInput) => PackageJson;
  pickDeps: (
    pkg: PackageJson,
    keys: string[],
    kind: "dependencies" | "devDependencies",
  ) => Record<string, string>;
  pickScripts: (pkg: PackageJson, keys: string[]) => Record<string, string>;
  stableJson: (value: unknown) => string;
  escapeHtml: (value: string) => string;
};

export type Renderer = (input: RenderInput) => string | null | Promise<string | null>;

export type PlannedFile = {
  path: string;
  content?: string;
  source?: string;
};
```

`errors.ts`:

```ts
export type ErrorCode = "validation" | "coming-soon" | "abort";

export class WebkitError extends Error {
  constructor(
    message: string,
    readonly code: ErrorCode = "validation",
  ) {
    super(message);
    this.name = "WebkitError";
  }
}

export const isWebkitError = (error: unknown): error is WebkitError => error instanceof WebkitError;
```

**Commit:** `feat(cli): add option and manifest types`

## Task 3.2 — Option catalog and presets

**Files:**

- `apps/cli/src/options.ts`
- `apps/cli/src/presets.ts`

`options.ts` exports option lists. Enabled and coming-soon values are both visible; hidden values are absent. Keep the labels exactly as the spec.

```ts
export type OptionStatus = "enabled" | "coming-soon";

export type Option = {
  value: string;
  label: string;
  status: OptionStatus;
  hint?: string;
};

export const CLIENTS: Option[] = [
  { value: "astro", label: "Astro (public site)", status: "enabled" },
  { value: "tanstack-router", label: "TanStack Router (private dashboard)", status: "enabled" },
  { value: "next", label: "Next.js", status: "coming-soon" },
  { value: "react-native", label: "React Native (Expo)", status: "coming-soon" },
  { value: "tanstack-start", label: "TanStack Start", status: "coming-soon" },
];

export const SERVERS: Option[] = [
  { value: "hono", label: "Hono", status: "enabled" },
  { value: "none", label: "None", status: "enabled" },
  { value: "express", label: "Express", status: "coming-soon" },
  { value: "fastify", label: "Fastify", status: "coming-soon" },
];

export const RUNTIMES: Option[] = [
  { value: "bun", label: "Bun", status: "enabled" },
  { value: "node", label: "Node.js", status: "enabled" },
];

export const LANGUAGES: Option[] = [
  { value: "typescript", label: "TypeScript", status: "enabled" },
  { value: "javascript", label: "JavaScript", status: "enabled" },
];

export const APIS: Option[] = [
  { value: "rest", label: "REST (Hono + zod-openapi)", status: "enabled" },
  { value: "orpc", label: "oRPC", status: "coming-soon" },
  { value: "trpc", label: "tRPC", status: "coming-soon" },
];

export const DATABASES: Option[] = [
  { value: "none", label: "None", status: "enabled" },
  { value: "postgres", label: "PostgreSQL (local)", status: "enabled" },
  { value: "mysql", label: "MySQL", status: "coming-soon" },
  { value: "mongodb", label: "MongoDB", status: "coming-soon" },
  { value: "sqlite", label: "SQLite / libSQL", status: "coming-soon" },
];

export const AUTH: Option[] = [
  { value: "none", label: "None", status: "enabled" },
  { value: "better-auth", label: "Better Auth", status: "enabled" },
];

export const MONOREPO_TOOLS: Option[] = [
  { value: "none", label: "None (bun --filter)", status: "enabled" },
  { value: "turborepo", label: "Turborepo", status: "enabled" },
  { value: "vite-plus", label: "Vite+", status: "enabled" },
];

export const findOption = (options: Option[], value: string) =>
  options.find((option) => option.value === value);
```

`presets.ts`:

```ts
import type { AuthId, ClientId, DbId, Selection, ServerId } from "./types.js";

export type Preset = {
  clients: ClientId[];
  server: ServerId;
  db: DbId;
  auth: AuthId;
};

export const PRESETS = {
  site: { clients: ["astro"], server: "none", db: "none", auth: "none" },
  app: { clients: ["tanstack-router"], server: "none", db: "none", auth: "none" },
  api: { clients: [], server: "hono", db: "postgres", auth: "better-auth" },
  fullstack: {
    clients: ["tanstack-router"],
    server: "hono",
    db: "postgres",
    auth: "better-auth",
  },
  hybrid: {
    clients: ["astro", "tanstack-router"],
    server: "hono",
    db: "postgres",
    auth: "better-auth",
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

export const isPresetName = (value: string): value is PresetName => value in PRESETS;
```

**Tests (`test/options.test.ts`):**

- Every enabled option list contains only supported values.
- `CLIENTS` has `astro` and `tanstack-router` enabled, `next`/`react-native`/`tanstack-start` coming soon.
- `DATABASES` does not contain any cloud provider.
- `PRESETS.hybrid.clients` has both clients.
- `isPresetName` rejects `"unknown"`.

**Commit:** `feat(cli): add option catalog and presets`

## Task 3.3 — Slug and name handling

**Files:**

- `apps/cli/src/slug.ts`
- `test/slug.test.ts`

```ts
import { WebkitError } from "./errors.js";

const INVALID = /^[a-z0-9][a-z0-9-_]*$/;
const PATHY = /[\\/]|\.\./;

export const slugify = (input: string) => {
  const trimmed = input.trim();
  if (PATHY.test(trimmed)) {
    throw new WebkitError("Project name must not contain a path");
  }
  return trimmed
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

export const assertSlug = (slug: string) => {
  if (!INVALID.test(slug)) {
    throw new WebkitError("Project name must match ^[a-z0-9][a-z0-9-_]*$");
  }
  return slug;
};
```

Tests:

- `"My App"` → `"my-app"`.
- `"my_app"` → `"my_app"` (underscore allowed).
- `"../evil"` → throws "must not contain a path".
- `"a/b"` → throws.
- Empty → throws from `assertSlug`.
- `"-lead"` and `"trail-"` → `assertSlug` rejects (must start with `[a-z0-9]`; trailing `-` is allowed by the regex, which is fine).

**Commit:** `feat(cli): normalize and validate project names`

## Task 3.4 — Resolve rules

**Files:**

- `apps/cli/src/resolve.ts`
- `test/resolve.test.ts`

Define a `Draft` where every dimension is optional, then `finalize`:

```ts
import { WebkitError } from "./errors.js";
import { PRESETS, isPresetName, type PresetName } from "./presets.js";
import { assertSlug, slugify } from "./slug.js";
import type {
  AppSpec,
  AuthId,
  ClientId,
  DbId,
  Layout,
  MonorepoTool,
  RenderContext,
  RuntimeId,
  Selection,
  ServerId,
} from "./types.js";

export type Draft = {
  name?: string;
  clients?: ClientId[];
  server?: ServerId;
  runtime?: RuntimeId;
  language?: "typescript" | "javascript";
  api?: "rest";
  db?: DbId;
  auth?: AuthId;
  monorepoTool?: MonorepoTool;
};

export type FinalizeResult = {
  selection: Selection;
  notices: string[];
  warnings: string[];
};

export function applyPreset(draft: Draft, preset: string | undefined): Draft {
  if (!preset) return draft;
  if (!isPresetName(preset)) {
    throw new WebkitError(`Unknown preset: ${preset}`);
  }
  const value = PRESETS[preset as PresetName];
  const defined = Object.fromEntries(
    Object.entries(draft).filter(([, v]) => v !== undefined),
  ) as Draft;
  return {
    ...value,
    ...defined,
    clients: defined.clients ?? value.clients,
  };
}

export function finalize(draft: Draft): FinalizeResult {
  const notices: string[] = [];
  const warnings: string[] = [];

  if (!draft.name) throw new WebkitError("Project name is required.");
  const slug = assertSlug(slugify(draft.name));

  const clients = [...new Set(draft.clients ?? [])];
  const server = draft.server ?? "none";

  if (clients.length === 0 && server === "none") {
    throw new WebkitError("Pick at least one client or a server.");
  }

  if (draft.language === "javascript") {
    warnings.push("Wrong answer, using TypeScript instead");
  }

  let db: DbId = draft.db ?? "none";
  let auth: AuthId = draft.auth ?? "none";

  if (server === "none") {
    if (db !== "none") notices.push("No server selected; database forced to none.");
    if (auth !== "none") notices.push("No server selected; auth forced to none.");
    db = "none";
    auth = "none";
  }

  if (auth === "better-auth" && db === "none") {
    notices.push("Better Auth requires a database; PostgreSQL selected.");
    db = "postgres";
  }

  if (db === "none" && auth !== "none") {
    throw new WebkitError("Auth requires a database.");
  }

  const appCount = clients.length + (server === "none" ? 0 : 1);
  const layout: Layout = appCount >= 2 ? "monorepo" : "single";

  const monorepoTool: MonorepoTool =
    layout === "monorepo" ? (draft.monorepoTool ?? "none") : "none";

  const selection: Selection = {
    name: draft.name,
    slug,
    clients,
    server,
    runtime: draft.runtime ?? "bun",
    language: "typescript",
    api: "rest",
    db,
    auth,
    layout,
    monorepoTool,
  };

  return { selection, notices, warnings };
}

export function buildContext(selection: Selection): RenderContext {
  const apps: AppSpec[] = [];

  if (selection.layout === "single") {
    if (selection.clients.includes("astro")) {
      apps.push({ id: "astro", dir: ".", pkgName: selection.slug, port: 4321 });
    }
    if (selection.clients.includes("tanstack-router")) {
      apps.push({ id: "tanstack-router", dir: ".", pkgName: selection.slug, port: 5173 });
    }
    if (selection.server === "hono") {
      apps.push({ id: "hono", dir: ".", pkgName: selection.slug, port: 3000 });
    }
  } else {
    if (selection.clients.includes("astro")) {
      apps.push({
        id: "astro",
        dir: "apps/public",
        pkgName: `@${selection.slug}/public`,
        port: 4321,
      });
    }
    if (selection.clients.includes("tanstack-router")) {
      apps.push({
        id: "tanstack-router",
        dir: "apps/private",
        pkgName: `@${selection.slug}/private`,
        port: 5173,
      });
    }
    if (selection.server === "hono") {
      apps.push({
        id: "hono",
        dir: "apps/api",
        pkgName: `@${selection.slug}/api`,
        port: 3000,
      });
    }
  }

  const hasServer = selection.server === "hono";
  const privateApp = apps.find((app) => app.id === "tanstack-router");
  const publicApp = apps.find((app) => app.id === "astro");
  const apiApp = apps.find((app) => app.id === "hono");

  const appUrl = privateApp
    ? `http://localhost:${privateApp.port}`
    : publicApp
      ? `http://localhost:${publicApp.port}`
      : `http://localhost:3000`;

  const origins = [
    ...(publicApp ? [`http://localhost:${publicApp.port}`] : []),
    ...(privateApp ? [`http://localhost:${privateApp.port}`] : []),
    ...(apiApp ? [`http://localhost:${apiApp.port}`] : []),
  ];

  return {
    ...selection,
    projectName: selection.name,
    apps,
    apiUrl: hasServer ? "http://localhost:3000" : "",
    appUrl,
    origins,
  };
}
```

**Tests (`test/resolve.test.ts`):**

| Input                                                             | Expect                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------- |
| no clients, server `none`                                         | throws `Pick at least one client or a server.`           |
| clients `astro`, server `none`                                    | single, db/auth none                                     |
| clients `[]`, server `hono`, db `postgres`                        | single, db postgres, auth none                           |
| clients `[]`, server `hono`, auth `better-auth`, db `none`        | db forced postgres, notice                               |
| clients `astro`, server `none`, db `postgres`, auth `better-auth` | db/auth forced none, notices                             |
| clients `astro`, server `hono`                                    | monorepo                                                 |
| clients `astro` + `tanstack-router`, server `none`                | monorepo                                                 |
| `language: "javascript"`                                          | selection.language `typescript`, warning exact text      |
| `monorepoTool: "turborepo"` with single                           | forced none                                              |
| `runtime` omitted                                                 | bun                                                      |
| `--preset api`                                                    | clients `[]`, server hono, db postgres, auth better-auth |
| explicit `clients` overrides preset                               | flag wins                                                |
| `My App`                                                          | slug `my-app`                                            |
| `../evil`                                                         | throws path error                                        |
| app dirs                                                          | `apps/public`, `apps/private`, `apps/api`                |
| package names                                                     | `@my-app/public`, etc.                                   |
| `appUrl`                                                          | private > public > api                                   |
| `origins`                                                         | selected ports + api                                     |
| `projectName`                                                     | equals the raw `name` input                              |

**Commit:** `feat(cli): resolve options into a validated selection`

## Task 3.5 — Messages and exit codes

**Files:**

- `apps/cli/src/messages.ts`
- `apps/cli/src/cli.ts` (error handling)

```ts
import pc from "picocolors";

export const messages = {
  wrongLanguage: () => pc.red("Wrong answer, using TypeScript instead"),
  comingSoon: (label: string) => pc.red(`${label} is coming soon.`),
  pickSomething: () => pc.red("Pick at least one client or a server."),
  cancelled: () => pc.red("Cancelled."),
};
```

Wrap CLI execution:

```ts
try {
  // ...
} catch (error) {
  if (isWebkitError(error)) {
    console.error(pc.red(error.message));
    process.exitCode = error.code === "abort" ? 1 : 1;
    return;
  }
  throw error;
}
```

Coming-soon flags must exit 1; JS flags exit 0.

**Commit:** `feat(cli): add local messages and exit handling`

---

# M4 — Manifests and file selection

## Task 4.1 — Manifest loader

**Files:**

- `apps/cli/src/manifest.ts`
- `test/manifest.test.ts`

```ts
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { z } from "zod";

import type { Conditions, Manifest } from "./types.js";

const conditionSchema = z.record(z.string(), z.union([z.string(), z.boolean()]));

const manifestSchema = z.object({
  id: z.string(),
  kind: z.enum(["client", "server"]),
  files: z.array(
    z.object({
      path: z.string(),
      when: conditionSchema.optional(),
      unless: conditionSchema.optional(),
      output: z.string().optional(),
    }),
  ),
  render: z.record(z.string(), z.string()).optional(),
});

export async function loadManifest(packagesDir: string, id: string): Promise<Manifest> {
  const raw = await readFile(join(packagesDir, id, "kit.manifest.json"), "utf8");
  return manifestSchema.parse(JSON.parse(raw)) as Manifest;
}

export function matchesConditions(
  conditions: Conditions | undefined,
  mode: "when" | "unless",
  values: Record<string, string | boolean>,
) {
  if (!conditions) return true;
  return Object.entries(conditions).every(([key, expected]) =>
    mode === "when" ? values[key] === expected : values[key] !== expected,
  );
}

export function matchesRule(
  rule: { when?: Conditions; unless?: Conditions },
  values: Record<string, string | boolean>,
) {
  return (
    matchesConditions(rule.when, "when", values) && matchesConditions(rule.unless, "unless", values)
  );
}
```

**Tests:**

- Parses a valid manifest.
- Rejects a missing `files` array.
- `when` requires all conditions.
- `unless` rejects any match.
- A rule with both `when` and `unless` must satisfy both.

**Commit:** `feat(cli): load and validate kit manifests`

## Task 4.2 — File selection engine

**Files:**

- `apps/cli/src/compose.ts` (selection half)
- `test/manifest.test.ts`

```ts
import { glob } from "tinyglobby";

import type { Manifest } from "./types.js";

export const NEVER_COPY = new Set([
  "kit.manifest.json",
  "AGENTS.md",
  "README.md",
  "opencode.json",
  "render.yaml",
  "netlify.toml",
  "DEPLOY.md",
  "bun.lock",
  ".gitignore",
  ".env.example",
  ".env",
  ".env.development",
  ".env.local",
]);

export const NEVER_COPY_GLOBS = [
  "node_modules/**",
  ".git/**",
  "dist/**",
  ".astro/**",
  ".output/**",
  "generated/**",
  "render/**",
  "*.tsbuildinfo",
];

export async function expandRulePaths(kitDir: string, manifest: Manifest) {
  const found = new Set<string>();
  for (const rule of manifest.files) {
    const matches = await glob(rule.path, {
      cwd: kitDir,
      dot: false,
      onlyFiles: true,
      ignore: NEVER_COPY_GLOBS,
    });
    for (const match of matches) {
      if (!NEVER_COPY.has(match)) found.add(match);
    }
  }
  return [...found];
}

export type SelectedFile = { src: string; dest: string };

export async function selectFiles(
  kitDir: string,
  manifest: Manifest,
  values: Record<string, string | boolean>,
): Promise<SelectedFile[]> {
  const selected = new Map<string, string>(); // dest -> src
  for (const rule of manifest.files) {
    if (!matchesRule(rule, values)) continue;
    const matches = await glob(rule.path, {
      cwd: kitDir,
      dot: false,
      onlyFiles: true,
      ignore: NEVER_COPY_GLOBS,
    });
    for (const match of matches) {
      if (NEVER_COPY.has(match)) continue;
      selected.set(rule.output ?? match, match);
    }
  }
  // Renders always win and are always included.
  for (const dest of Object.keys(manifest.render ?? {})) {
    selected.set(dest, "");
  }
  return [...selected].map(([dest, src]) => ({ dest, src }));
}
```

A `src` of `""` marks a render-only destination. `planProject` replaces it with the rendered content.

Note: `rule.output` is a single-file rename (it would collapse a glob), so manifests only use it on exact paths. The test suite asserts this.

Condition values:

```ts
export const conditionValues = (ctx: RenderContext) => ({
  auth: ctx.auth,
  db: ctx.db,
  server: ctx.server,
  runtime: ctx.runtime,
  layout: ctx.layout,
  monorepoTool: ctx.monorepoTool,
});
```

**Tests:**

- `when: { auth: "better-auth" }` excludes files when `auth` is none.
- `unless` works.
- Overlapping rules dedupe.
- `NEVER_COPY` is respected even if a rule matches.
- `render` keys are always selected, with `src: ""`.
- `output` renames a single file and keeps the original `src`.

**Commit:** `feat(cli): select kit files from manifest rules`

## Task 4.3 — Write the three manifests

**Files:**

- `packages/hono/kit.manifest.json`
- `packages/tanstack-router/kit.manifest.json`
- `packages/astro/kit.manifest.json`

`packages/hono/kit.manifest.json`:

```json
{
  "id": "hono",
  "kind": "server",
  "files": [
    { "path": "src/index.ts" },
    { "path": "src/utils/app-error.ts" },
    { "path": "src/utils/create-hono.ts" },
    { "path": "src/utils/factory.ts" },
    { "path": "src/utils/openapi-responses.ts" },
    { "path": "src/utils/response.ts" },
    { "path": "src/utils/validation.ts" },
    { "path": "src/utils/verify-request.ts" },
    { "path": "src/middlewares/favicon.ts" },
    { "path": "src/middlewares/not-found.ts" },
    { "path": "src/middlewares/on-error.ts" },
    { "path": "src/middlewares/pino-logger.ts" },
    { "path": "src/views/docs-page.ts" },
    { "path": "tsconfig.json" },
    { "path": "biome.jsonc" },
    { "path": "src/config/auth.ts", "when": { "auth": "better-auth" } },
    { "path": "src/config/db.ts", "when": { "db": "postgres" } },
    { "path": "src/middlewares/set-db.ts", "when": { "db": "postgres" } },
    { "path": "src/middlewares/verify-auth.ts", "when": { "auth": "better-auth" } },
    { "path": "src/modules/auth/**", "when": { "auth": "better-auth" } },
    { "path": "src/modules/example/example.api.ts", "when": { "auth": "better-auth" } },
    {
      "path": "src/modules/example/example.api.minimal.ts",
      "when": { "auth": "none" },
      "output": "src/modules/example/example.api.ts"
    },
    { "path": "src/modules/example/*.schema.ts", "when": { "auth": "better-auth" } },
    { "path": "src/modules/example/*.validator.ts", "when": { "auth": "better-auth" } },
    { "path": "src/modules/example/*.service.ts", "when": { "auth": "better-auth" } },
    { "path": "src/utils/better-auth/**", "when": { "auth": "better-auth" } },
    { "path": "src/utils/seed-db.ts", "when": { "auth": "better-auth" } },
    { "path": "src/utils/mailer.ts", "when": { "auth": "better-auth" } },
    { "path": "src/emails/**", "when": { "auth": "better-auth" } },
    { "path": "drizzle.config.ts", "when": { "db": "postgres" } },
    { "path": "drizzle/**", "when": { "db": "postgres" } }
  ],
  "render": {
    "package.json": "./render/package-json.ts",
    ".env.example": "./render/env-example.ts",
    "src/config/env.ts": "./render/env.ts",
    "src/utils/create-app.ts": "./render/create-app.ts",
    "src/routes/index.ts": "./render/routes-index.ts",
    "src/types/index.ts": "./render/types-index.ts",
    "src/views/landing-page.ts": "./render/landing-page.ts",
    "src/emails/layout.tsx": "./render/email-layout.ts"
  }
}
```

The `render` keys are render-only outputs. Exact-path render keys must not also
appear as exact-path copy rules (`package.json`, `.env.example`, `src/config/env.ts`,
`src/utils/create-app.ts`, `src/routes/index.ts`, `src/types/index.ts`,
`src/views/landing-page.ts`, `src/emails/layout.tsx`). Glob copy rules may still
match a render key — for example `src/emails/**` matches `src/emails/layout.tsx` —
and the render map always wins.

`src/modules/example/example.api.ts` is a **conditional copy**, not a render: the full CRUD file is copied when `auth=better-auth`, and `example.api.minimal.ts` is copied under the same destination when `auth=none`. This keeps the CRUD source real and typechecked instead of embedding ~90 lines in a renderer.

`packages/tanstack-router/kit.manifest.json`:

```json
{
  "id": "tanstack-router",
  "kind": "client",
  "files": [
    { "path": "vite.config.ts" },
    { "path": "tsconfig.json" },
    { "path": "tsconfig.app.json" },
    { "path": "tsconfig.node.json" },
    { "path": ".oxlintrc.json" },
    { "path": ".oxfmtrc.json" },
    { "path": "public/**" },
    { "path": "src/**" }
  ],
  "render": {
    "package.json": "./render/package-json.ts",
    ".env.example": "./render/env-example.ts",
    "index.html": "./render/index-html.ts",
    "src/config/app.ts": "./render/app-name.ts"
  }
}
```

Note: `src/**` includes no generated route tree in the source kit. The composer also excludes `generated/**`. `src/**` also matches `src/config/app.ts`, which is a render key; the render map always wins, so it is generated, not copied.

`packages/astro/kit.manifest.json`:

```json
{
  "id": "astro",
  "kind": "client",
  "files": [
    { "path": "astro.config.mjs" },
    { "path": "tsconfig.json" },
    { "path": "public/**" },
    { "path": "src/**" }
  ],
  "render": {
    "package.json": "./render/package-json.ts",
    ".env.example": "./render/env-example.ts"
  }
}
```

**Commit:** `feat(kits): add composition manifests`

## Task 4.4 — Manifest coverage test

**File:** `test/manifest.test.ts`

For each kit:

1. Expand every rule path ignoring conditions (use `expandRulePaths`).
2. Add every `manifest.render` key to the same set.
3. Walk the kit with `glob("**/*", { cwd, onlyFiles: true, ignore: NEVER_COPY_GLOBS })` (which already ignores `render/**`).
4. Assert every walked file is in the set or in `NEVER_COPY`.

This fails when a new source file is added without a manifest rule, or when a rendered output has no manifest entry.

Also assert:

- Every `render` key is a relative path with no `..`.
- Every `render` key exists as a source file in the kit.
- Every render module path exists.
- Every `when` key is one of `auth`, `db`, `server`, `runtime`, `layout`, `monorepoTool`.

**Commit:** `test(cli): assert manifests cover every kit file`

---

# M5 — Renderers

## Task 5.1 — Shared package.json renderer

**Files:**

- `apps/cli/src/render/package-json.ts`
- `test/render.test.ts`

`apps/cli/src/render/package-json.ts` exports the helpers. Kit renderers receive them through `input.helpers`; they import only the `RenderInput` type with `import type { RenderInput } from "../../cli/src/types.js"` and have no runtime dependency on CLI code.

```ts
import type { PackageJson, RenderHelpers, RenderInput } from "../types.js";

export const basePackageJson = (input: RenderInput): PackageJson => {
  const pkg = structuredClone(input.pkg);
  pkg.name = input.app.pkgName;
  pkg.version = "0.0.0";
  pkg.private = true;
  delete pkg.description;
  delete pkg.repository;
  delete pkg.homepage;
  delete pkg.bugs;
  delete pkg.funding;
  delete pkg.packageManager;
  return pkg;
};

export const pickDeps = (
  pkg: PackageJson,
  keys: string[],
  kind: "dependencies" | "devDependencies",
) => {
  const source = pkg[kind] ?? {};
  const result: Record<string, string> = {};
  for (const key of keys) if (source[key]) result[key] = source[key];
  return result;
};

export const pickScripts = (pkg: PackageJson, keys: string[]) => {
  const source = pkg.scripts ?? {};
  const result: Record<string, string> = {};
  for (const key of keys) if (source[key]) result[key] = source[key];
  return result;
};

export const stableJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const renderHelpers: RenderHelpers = {
  basePackageJson,
  pickDeps,
  pickScripts,
  stableJson,
  escapeHtml,
};
```

**Tests:** base sets name/version/private; removes repository metadata; picks only requested deps; `escapeHtml` escapes all five characters.

**Commit:** `feat(cli): add shared package.json render helpers`

## Task 5.2 — API renderers

**Files:**

- `packages/hono/render/package-json.ts`
- `packages/hono/render/env-example.ts`
- `packages/hono/render/env.ts`
- `packages/hono/render/create-app.ts`
- `packages/hono/render/routes-index.ts`
- `packages/hono/render/types-index.ts`
- `packages/hono/render/landing-page.ts`
- `packages/hono/render/email-layout.ts`

Each default-exports a `Renderer`. Every renderer uses `input.helpers` for shared work; no renderer imports CLI runtime code.

### `package-json.ts`

Rules:

- Start from `input.helpers.basePackageJson(input)`.
- Always dependency set: `@hono/node-server`, `@hono/zod-openapi`, `@hono/zod-validator`, `hono`, `hono-pino`, `pino`, `pino-pretty`, `zod`.
- Always dev set: `@biomejs/biome`, `@types/node`, `tsc-alias`, `typescript`.
- With auth: `better-auth`, `@node-rs/argon2`, `react`, `react-dom`, `react-email`; dev: `@react-email/ui`, `@types/react`, `@types/react-dom`, `@better-auth/cli`.
- With db: `drizzle-orm`, `drizzle-zod`, `drizzle-seed`, `pg`; dev: `drizzle-kit`, `@types/pg`.
- With runtime node: add `tsx` to devDependencies.
- Never include `@neondatabase/serverless`, `nodemailer`, `@types/nodemailer`, `@scalar/hono-api-reference`.
- Scripts:
  - Always: `dev`, `build`, `start`, `format`, `lint`, `type-check`, `fix`.
  - With db: `db:push`, `db:generate`, `db:studio`.
  - With auth: `db:auth`, `db:seed`, `email:dev`, `email:build`, `email:export`.
- `dev`:
  - bun: `bun run --watch --env-file=.env.development src/index.ts`
  - node: `node --watch --env-file=.env.development --import tsx src/index.ts`
- `build`: `tsc && tsc-alias`.
- `start`: `node dist/index.js`.

### `env-example.ts`

Render `null` only if there is no server (not possible for this kit). Content:

```
# ─── Server ──────────────────────────────────────────────────
APP_NAME="<ctx.projectName>"
PORT="3000"
NODE_ENV="development"
LOG_LEVEL="info"
APP_URL="<ctx.appUrl>"
CORS_ORIGINS="<ctx.origins.join(",")>"

# ─── Database (local PostgreSQL) ─────────────────────────────
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/<ctx.slug>?sslmode=disable"

# ─── Authentication (Better Auth) ────────────────────────────
BETTER_AUTH_URL="http://localhost:3000"
BETTER_AUTH_SECRET="change-me-to-a-secret-at-least-32-characters"
BETTER_AUTH_TRUSTED_ORIGINS="<ctx.origins.join(",")>"
```

`<ctx.projectName>` is stripped of `"`, `\r`, and `\n` before insertion so the value stays valid dotenv syntax. Omit the Database section when `db=none`. Omit the Auth section when `auth=none`. No Google section ever.

### `env.ts`

Render a `z.object` with only the needed keys, preserving the source kit's style and imports (`import { validateEnv, zEnum, zStringToInteger } from "@/utils/validation.js";` and `import { z } from "zod";`):

- Always: `APP_NAME` (`z.string().default(<quoted projectName>)`), `PORT` (`zStringToInteger("PORT", 3000)`), `NODE_ENV` (`zEnum([...], "development")`), `LOG_LEVEL` (`zEnum([...], "info")`), `APP_URL` (`z.url().default("http://localhost:3000")`), `CORS_ORIGINS` (`z.string().default("")`).
- With db: `DATABASE_URL` with the postgres protocol refine, exactly as the source kit.
- With auth: `BETTER_AUTH_SECRET`, `BETTER_AUTH_TRUSTED_ORIGINS`, `BETTER_AUTH_URL`.
- Never: `GOOGLE_APP_PASS`, `GOOGLE_APP_USER`.

### `create-app.ts`

Always import/use the base middleware. Include `setDb` import and `app.use("*", setDb())` only with db.

### `routes-index.ts`

- Always: landing page, health, error test, example routes, docs page, OpenAPI JSON.
- The OpenAPI `info.title` is `` `${ctx.projectName} API` `` (built with `JSON.stringify` so quotes in the name cannot break the source).
- With auth: import `auth`, mount `/api/v1/auth/*`, merge `authSpec` into the OpenAPI document, keep the `Auth` tag override.
- Without auth: no auth import, no `.on("/api/v1/auth/*")` route, no `authSpec`/`authPaths`/`authTag` logic, no `components` merge from auth.
- The docs route is `.get("/api/v1/docs", (c) => c.html(docsPage))`; the source's `Scalar(...)` call is gone.

### `types-index.ts`

- Always: `logger: PinoLogger`.
- With db: `db: NodePgDatabase`.
- With auth: `user`/`session` from `BetterAuth`.

### `example-api`

Not a renderer. The manifest copies the full CRUD file when `auth=better-auth` and copies `src/modules/example/example.api.minimal.ts` to the same destination when `auth=none`. See Task 1.7 for the minimal source file.

### `landing-page.ts`

Copy the current HTML, replace the title with `input.helpers.escapeHtml(ctx.projectName)`, keep the local `/api/v1/docs` link. Every interpolation into HTML goes through `escapeHtml`.

### `email-layout.ts`

Return `null` when `auth=none` so the file never appears in an auth-free project.
Otherwise same as the source layout, but:

- Heading text is a JSX string expression: `{${JSON.stringify(ctx.projectName)}}` (the renderer emits the quoted expression, so quotes in the name cannot break the TSX).
- Footer is plain text with the same expression.
- No external link.

**Tests (`test/render.test.ts`):**

- `package-json` for four combos: assert dep presence/absence and script presence/absence.
- `env-example` for four combos: no `GOOGLE`, no `neon`, local DB URL, auth only when selected.
- `routes-index` with auth none: no `auth.handler`, no `authSpec`.
- `types-index` with auth/db none: no `BetterAuth`, no `db`.
- `create-app` with db none: no `setDb`.
- `example.api.minimal.ts` source: no `verifyAuth`, no `postServices`, no `example.service` import.
- `email-layout` no `https://`.
- Snapshots for each output.

**Commit:** `feat(hono): add feature-aware renderers`

## Task 5.3 — Frontend renderers

**Files:**

- `packages/tanstack-router/render/package-json.ts`
- `packages/tanstack-router/render/env-example.ts`
- `packages/tanstack-router/render/index-html.ts`
- `packages/tanstack-router/render/app-name.ts`
- `packages/astro/render/package-json.ts`
- `packages/astro/render/env-example.ts`

TanStack `package-json`:

- `input.helpers.basePackageJson(input)`.
- Keep the kit's scripts as-is (`dev`, `build`, `typecheck`, `lint`, `fmt`, `fmt:check`, `preview`).
- Keep dependencies/devDependencies unchanged.

TanStack `env-example`:

- Return `null` when `ctx.server === "none"`.
- Else:

```
VITE_API_BASE="${ctx.apiUrl}"
```

TanStack `index-html`:

- Emit the cleaned `index.html` (no font links, `/favicon.svg`, `/src/app.tsx` entry).
- `<title>` is `input.helpers.escapeHtml(ctx.projectName)`.
- `<html lang="en">`, no class attribute.

TanStack `app-name`:

- Emit `export const APP_NAME = ${JSON.stringify(ctx.projectName)};\n`.

Astro `package-json`:

- `input.helpers.basePackageJson(input)`.
- Keep scripts (`dev`, `build`, `check`, `preview`); they already include `cross-env ASTRO_TELEMETRY_DISABLED=1`.
- Keep dependencies (`astro`) and devDependencies (`@astrojs/check`, `cross-env`, `typescript`).

Astro `env-example`:

- Return `null` when no server.
- Else:

```
PUBLIC_API_URL="${ctx.apiUrl}"
```

**Tests:** `null` when no server; content when server; package name for single vs monorepo; `index-html` title contains the project name and no `https://`; `app-name` emits a quoted constant.

**Commit:** `feat(kits): add frontend package and env renderers`

## Task 5.4 — Renderer contract test

**File:** `test/render.test.ts`

Import every renderer from its manifest path and call it with a fixed context and `renderHelpers`. Assert:

- Every renderer returns a string or `null`.
- Every non-null result is deterministic across two calls.
- Every non-null `package.json` parses as JSON.
- Every non-null `.env.example` contains no `https://` (only `http://localhost`).

**Commit:** `test(cli): verify renderer contract`

---

# M6 — Root renderers and composition

## Task 6.1 — Root package.json and gitignore

**Spike S3 result:** `bun run --filter '*' dev` starts both packages concurrently on
Bun 1.4.5 (verified with two `apps/*` packages that log then sleep), so the `none`
task runner keeps the plain filter script and no `scripts/dev.ts` is generated.

**Files:**

- `apps/cli/src/root.ts`
- `test/compose.test.ts`

`renderRootPackageJson(ctx)`:

- Single: return `null` (the app's package.json is the root).
- Monorepo:
  - `name: ctx.slug`, `private: true`, `type: "module"`, `workspaces: ["apps/*"]`.
  - `scripts.dev`/`scripts.build` by tool:
    - none: `bun run --filter '*' dev` / `... build`
    - turborepo: `cross-env TURBO_TELEMETRY_DISABLED=1 turbo run dev` / `... build`
    - vite-plus: `vp run dev` / `vp run build` (prefix telemetry env if the spike requires it)
  - devDependencies:
    - turbo: `turbo`, `cross-env`
    - vite-plus: `vite-plus` (+ `cross-env` if needed)
    - none: none

`renderGitignore()`:

```
node_modules/
dist/
.astro/
.output/
generated/
*.tsbuildinfo
.env
.env.*
!.env.example
.emails/
.DS_Store
```

`renderReadme(ctx)` and `renderAgents(ctx)` are in `src/render/readme.ts`.

**Tests:** single → null; monorepo → scripts per tool; no `$schema`/remote URL in JSON.

**Commit:** `feat(cli): render root package and gitignore`

## Task 6.2 — Turborepo and Vite+ configs (spike S1)

**Spike S1 result (vite-plus 1.9.0):** `vp run <task>` only selects the current
package; workspace tasks need `vp run -r <task>`. No root `vite.config.ts` is
required, and no telemetry/analytics/remote-reporting code exists in the package
(the only `fetch` calls are npm-registry helpers; task caching is local under
`node_modules/.vite/task-cache`). Remote cache is opt-in via `--remote-cache`.
So the root scripts are `vp run -r dev` and `vp run -r build`, no telemetry env
var is needed, and Vite+ stays in the option catalog.

**Files:**

- `apps/cli/src/root.ts`
- `test/compose.test.ts`

`turbo.json` (no `$schema`):

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", "build/**", ".astro/**", ".output/**"]
    },
    "dev": { "cache": false, "persistent": true }
  }
}
```

Vite+ root `vite.config.ts`: **spike first.**

```pwsh
cd C:\Users\mehedi-etlimited\AppData\Local\Temp
New-Item -ItemType Directory viteplus-spike
cd viteplus-spike
bun init -y
bun add -d vite-plus
bunx vp --help
Get-ChildItem node_modules\vite-plus -Recurse -File | Select-String -Pattern 'telemetry|posthog|sentry|fetch\('
```

Then:

1. Find the exported `defineConfig` path (`vite-plus` or `vite-plus/config`).
2. Create a two-package workspace and run `vp run build`.
3. Inspect whether `vp` writes a telemetry config or makes a network call.
4. Record the exact root config shape and telemetry opt-out in this plan.

If no opt-out exists and `vp` phones home, **drop `vite-plus`** from `options.ts`, `types.ts`, presets, the spec, and the verify matrix. Replace its case with another Turborepo case. Do not ship a remote-reporting tool.

If the opt-out is an env var, prefix the root scripts with `cross-env <VAR>=1` and add `cross-env` to root devDependencies.

**Commit:** `feat(cli): render monorepo task-runner config`

## Task 6.3 — README and AGENTS renderers

**Files:**

- `apps/cli/src/render/readme.ts`
- `test/render.test.ts`

`renderReadme(ctx)`:

- Title `<ctx.projectName>`.
- "Generated locally by webkit."
- Apps table (dir, package name, port).
- Setup:
  - `bun install`
  - Copy `.env.example` to `.env.development` for the API.
  - Create a local Postgres database named `<ctx.slug>` when db=postgres.
  - `bun run dev` (monorepo) or the app command (single).
- Ports.
- API docs `http://localhost:3000/api/v1/docs` when server.
- Auth emails: written to `apps/api/.emails/` (or `.emails/` in single).
- Local-only note: no remote services; install is the only registry call.
- No external URLs.

`renderAgents(ctx)`:

- Layout, commands, feature flags (what was generated), conventions (each app keeps its own tooling), local-only rule.

**Tests:** exact sections present; no `https://` outside localhost; single vs monorepo paths.

**Commit:** `feat(cli): render project readme and agent guide`

## Task 6.4 — `planProject` and `writeProject`

**Files:**

- `apps/cli/src/compose.ts`
- `apps/cli/src/fs.ts`
- `test/compose.test.ts`

```ts
export async function planProject(packagesDir: string, ctx: RenderContext): Promise<PlannedFile[]>;
```

Steps:

1. Start with root files:
   - `.gitignore`
   - `README.md`
   - `AGENTS.md`
   - monorepo only: `package.json`, plus `turbo.json` or `vite.config.ts`; `scripts/dev.ts` if S3 required it.
2. For each app in `ctx.apps`:
   - Find its kit id: `astro` → `astro`, `tanstack-router` → `tanstack-router`, `hono` → `hono`.
   - `loadManifest` and read the kit's `package.json` once into `pkg`.
   - `selectFiles` with `conditionValues(ctx)` returns `{ src, dest }` pairs.
   - For each pair:
     - `destPath = join(app.dir, dest)`.
     - Render when `manifest.render?.[dest]` exists (which also covers `src === ""`): dynamically import the renderer from `join(kitDir, renderPath)`, call `{ ctx, app, pkg, helpers: renderHelpers }`. If it returns `null`, skip the file; otherwise push `{ path: destPath, content }`.
     - Otherwise push `{ path: destPath, source: join(kitDir, src) }`.
3. Deduplicate by destination; a rendered file replaces a copied one.
4. Sort by `path` for deterministic dry-run output.

`writeProject` copies `source` files byte-for-byte and writes `content` files as UTF-8, creating parent directories as needed.

`fs.ts`:

```ts
export async function assertEmptyOrForce(target: string, force: boolean) {
  if (!existsSync(target)) return;
  const stats = await stat(target);
  if (!stats.isDirectory()) {
    if (!force)
      throw new WebkitError(`Target exists and is not a directory: ${target}. Use --force.`);
    return;
  }
  const entries = await readdir(target);
  if (entries.length === 0) return;
  if (!force) throw new WebkitError(`Target directory is not empty: ${target}. Use --force.`);
}
```

`writeProject(files, target, { force })`:

1. `assertEmptyOrForce`.
2. Create a temp dir: `join(dirname(target), `.${basename(target)}.webkit-${randomUUID()}`)`.
3. Write each file (mkdir recursive; copy or write content).
4. If target exists, `rm(target, { recursive: true, force: true })`.
5. `rename(temp, target)`.
6. On error, remove temp.

**Tests:**

- `planProject` for `site`, `app`, `api`, `fullstack`, `hybrid`.
- Single paths are at the root; monorepo paths under `apps/`.
- API auth none excludes `src/config/auth.ts`, `src/emails/**`, `src/middlewares/verify-auth.ts`, `src/utils/better-auth/**`.
- API db none excludes `src/config/db.ts`, `src/middlewares/set-db.ts`, `drizzle.config.ts`, `drizzle/**`.
- API auth+db includes all.
- No kit `README.md`, `AGENTS.md`, `opencode.json`, `render.yaml`, `netlify.toml`, `bun.lock`, `.gitignore` in any plan.
- No `src/utils/transporter.ts`.
- Render keys win over copied files.

**Commit:** `feat(cli): compose kit files and render project trees`

## Task 6.5 — Dry-run output

**Files:**

- `apps/cli/src/create.ts`
- `test/create.test.ts`

`createProject` signature:

```ts
export type CreateOptions = {
  packagesDir: string;
  target: string; // absolute path
  ctx: RenderContext;
  dryRun?: boolean;
  force?: boolean;
};

export async function createProject(
  options: CreateOptions,
): Promise<{ files: string[]; target: string }>;
```

It calls `planProject(packagesDir, ctx)`, maps each `PlannedFile` to its absolute destination, and:

- `dryRun: true` → returns the sorted absolute paths without touching the disk.
- otherwise → `writeProject(files, target, { force })` and returns the sorted absolute paths.

**Tests:** dry-run returns the same file list as a real create; target is not created; dry-run does not modify an existing target.

**Commit:** `feat(cli): support dry-run project planning`

---

# M7 — CLI UX and create pipeline

## Task 7.1 — Prompts

**Files:**

- `apps/cli/src/prompts.ts`
- `test/cli.test.ts` (spawn only for prompt-free flags; prompt logic tested indirectly)

Use `@clack/prompts`.

```ts
import { confirm, isCancel, multiselect, select, text } from "@clack/prompts";
import pc from "picocolors";

import { messages } from "./messages.js";
```

Behavior:

- `askName`: `text`, validate with `assertSlug(slugify(value))`.
- `askClients`: `multiselect` with a `__none__` option labeled `None (backend only)`. If `__none__` is selected with anything else, print red "Pick at least one client or a server." and repeat. If only `__none__`, return `[]`.
- Coming-soon clients: if selected, print red and repeat.
- `askServer`: if clients empty, only `hono` + coming-soon servers (no `none`). If clients non-empty, include `none`. Coming-soon loop.
- `askRuntime`: select.
- `askLanguage`: select; if `javascript`, print `messages.wrongLanguage()` and return `"typescript"`.
- If `server === "none"`, skip the API, DB, and auth prompts; set `api: "rest"`, `db: "none"`, `auth: "none"`.
- `askApi`: select; coming-soon loop.
- `askDb`: select; coming-soon loop.
- `askAuth`: select. If `better-auth` and db `none`, set db `postgres` and print a notice.
- `askMonorepoTool`: select (only when layout is monorepo).
- `askConfirm`: confirm; cancel → `WebkitError("Cancelled.", "abort")`.

All `isCancel` results throw an abort error.

**Commit:** `feat(cli): add interactive prompts with local-only guards`

## Task 7.2 — Flags and preset application

**Files:**

- `apps/cli/src/cli.ts`
- `test/cli.test.ts`

Args:

```ts
args: {
  name: { type: "positional", required: false },
  clients: { type: "string" },
  server: { type: "string" },
  runtime: { type: "string" },
  lang: { type: "string" },
  api: { type: "string" },
  db: { type: "string" },
  auth: { type: "string" },
  "monorepo-tool": { type: "string" },
  preset: { type: "string" },
  "dry-run": { type: "boolean", default: false },
  force: { type: "boolean", default: false },
  yes: { type: "boolean", default: false },
  install: { type: "boolean", default: false },
  "no-install": { type: "boolean", default: false },
  git: { type: "boolean", default: false },
  "no-git": { type: "boolean", default: false },
}
```

If citty supports `--no-<flag>` negation, use it and remove the explicit `no-*` args. Verify in a test.

Parsing:

- `--clients` comma-split; `none` → `[]`; every value must be in `CLIENTS`; coming-soon → `WebkitError("<label> is coming soon.", "coming-soon")`; unknown → validation error.
- `--server`, `--runtime`, `--api`, `--db`, `--auth`, `--monorepo-tool`: same validation.
- `--lang js|javascript` → warning, TS; `ts|typescript` → TS.
- `--preset` applied first; explicit flags override. To detect explicit flags, compare `args.<name> !== undefined` (string args) and `args.<bool> === true` (booleans).
- Non-interactive (`!process.stdin.isTTY`) and missing required values → `WebkitError` listing the missing flags.
- `--yes` skips confirmation.

**Tests (spawn `bun src/index.ts` with `cwd` set to a fresh `mkdtemp` dir; clean up after each):**

- `create demo --preset site --yes --no-install` → exit 0.
- `create demo --preset site --yes --lang js` → exit 0; stdout contains `Wrong answer, using TypeScript instead`.
- `create demo --preset site --yes --server express` → exit 1; stdout contains `Express is coming soon.`
- `create demo --clients none --server none --yes` → exit 1; contains `Pick at least one client or a server.`
- `create demo --preset api --yes --db none` → db forced postgres; generated env has DATABASE_URL.
- `create demo --preset site --yes --db postgres` → db forced none; no DATABASE_URL.
- `create demo --preset unknown --yes` → exit 1.
- `create ../evil --preset site --yes` → exit 1.

**Commit:** `feat(cli): parse presets and flags with rule enforcement`

## Task 7.3 — Summary, confirm, create

**Files:**

- `apps/cli/src/cli.ts`
- `apps/cli/src/create.ts`

Flow:

1. Resolve preset + flags.
2. Prompt for missing values (TTY only).
3. `finalize`; print warnings/notices in red/yellow.
4. Compute `target = resolve(process.cwd(), selection.slug)`. Refuse to write into the CLI's own repo or a parent of cwd.
5. Print summary (exact labels from the spec).
6. If not `--yes`, confirm.
7. `createProject`.
8. If `--install`, run `bun install` in the target.
9. If `--git`, run `git init` in the target.
10. Print "Created <target>" and the file count.

Summary shape:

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

**Commit:** `feat(cli): create projects with summary and confirmation`

## Task 7.4 — Install and git

**Files:**

- `apps/cli/src/create.ts`

Use `Bun.spawn`:

```ts
const proc = Bun.spawn(["bun", "install"], { cwd: target, stdout: "inherit", stderr: "inherit" });
const code = await proc.exited;
if (code !== 0) throw new WebkitError("bun install failed.");
```

Git:

```ts
const init = Bun.spawn(["git", "init", "--initial-branch=main"], { cwd: target, ... });
```

Do not commit automatically; user git identity may be unset. README mentions the next step.

**Commit:** `feat(cli): optionally install dependencies and init git`

## Task 7.5 — Integration tests

**Files:**

- `test/create.test.ts`
- `test/cli.test.ts`

- Real create into `mkdtemp(join(tmpdir(), "webkit-"))`.
- Assert `package.json` name, workspaces, app dirs.
- Non-empty target fails; `--force` succeeds.
- Dry-run writes nothing.
- No-remote guard passes for `site`, `app`, `api`, `fullstack`, `hybrid`.
- Spawn tests from Task 7.2.
- Cleanup temp dirs in `afterEach`.

**Commit:** `test(cli): add create and spawn integration tests`

---

# M8 — Local-only guard and verification matrix

## Task 8.1 — Guard

**Files:**

- `apps/cli/src/guard.ts`
- `test/guard.test.ts`

```ts
export type GuardResult = { ok: boolean; violations: string[] };
export async function scanProject(dir: string): Promise<GuardResult>;
```

Implementation:

- `glob("**/*", { cwd: dir, onlyFiles: true, dot: true, ignore: ["node_modules/**", ".git/**", "bun.lock", "bun.lockb", "dist/**", ".astro/**", ".output/**", "generated/**", ".emails/**"] })`.
- Skip binary extensions: `.png .jpg .jpeg .gif .webp .ico .woff .woff2 .ttf .otf .pdf`.
- Read text.
- Remove allowed patterns before scanning:
  - `https?://(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(/[^\s"')]*)?`
  - `http://www\.w3\.org/2000/svg`
- Flag remaining `https?://`.
- Flag forbidden strings:
  - `@neondatabase/serverless`, `nodemailer`, `@scalar/hono-api-reference`, `@fontsource`
  - `fonts.googleapis`, `fonts.gstatic`, `cdn.jsdelivr`, `unpkg.com`, `esm.sh`
  - `telemetry.astro.build`, `posthog.com`, `sentry.io`, `segment.io`, `google-analytics.com`
  - `bunx github`
  - Do **not** flag the literal word `telemetry`: `ASTRO_TELEMETRY_DISABLED=1` and `TURBO_TELEMETRY_DISABLED=1` must appear in the scripts.
- Parse `package.json` and check dependency keys for forbidden packages.
- Ignore the string `http://www.w3.org/2000/svg` in SVG files.

Return every violation as `<relative path>: <match>`.

**Tests:**

- Clean localhost project → ok.
- File with `https://example.com` → violation.
- `package.json` with `nodemailer` → violation.
- `fonts.googleapis.com` → violation.
- SVG namespace → ok.

**Commit:** `feat(cli): add a no-remote-reference guard`

## Task 8.2 — Verify script

**Files:**

- `scripts/verify.ts`

Cases (Appendix C). For each:

1. `mkdtemp`.
2. Run `bun apps/cli/src/index.ts create <name> --... --yes --no-install` with `cwd` temp.
3. `bun install` in the created dir.
4. Run the checks.
5. `scanProject`.
6. On success, remove the dir; on failure, keep it and print the path.

Checks:

- Astro: `bun run check`, `bun run build`.
- TanStack: `bun run build`, `bun run typecheck` (build generates `generated/routes.ts` first).
- Hono: `bun run type-check`, `bun run build`.
- Monorepo root build:
  - none: `bun run build`
  - turborepo: `bun run build`
  - vite-plus: `bun run build`
- Then per app:
  - Astro: `bun run --cwd apps/public check`? Use `run(["bun","run","check"], join(dir,"apps/public"))`.
  - TanStack: `run(["bun","run","build"], appDir)` then `run(["bun","run","typecheck"], appDir)`.
  - Hono: `run(["bun","run","type-check"], appDir)` then `run(["bun","run","build"], appDir)`.

Print a table: case, create, install, build, guard.

**Commit:** `test: add the local verification matrix`

## Task 8.3 — Run the matrix and fix

Run `bun run verify`. Fix failures in this order:

1. Manifest gaps (coverage test should have caught them).
2. Renderer imports (auth/db removed but still referenced).
3. Root script syntax (Bun filter / turbo / vp).
4. Astro content API/types.
5. TanStack generated route tree ordering.
6. Node runtime script.

Each fix gets its own commit: `fix(cli): ...`.

**Exit check:** 10/10 green.

## Task 8.4 — Offline smoke test

Manual, after a warm install:

1. Generate `site`, `app`, `api` into temp dirs.
2. `bun install` once.
3. Disconnect the network (disable Wi-Fi/Ethernet).
4. Run `bun run build` (and `bun run check` for Astro) in each.
5. Confirm no fetch errors.

Record the result in the commit message: `test: verify builds with the network disconnected`.

---

# M9 — Local workflow and docs

## Task 9.1 — Root docs

**Files:**

- `README.md`
- `AGENTS.md`

README:

- What webkit is.
- Source layout.
- `bun install`, `bun link`, `webkit create`.
- `bun test`, `bun run verify`.
- Local-only rule.
- No publish instructions.

AGENTS:

- Repo conventions.
- Kit tooling boundaries (Biome vs oxlint/oxfmt).
- Manifest rule: every file needs a rule; run the coverage test.
- Local-only rule.

**Commit:** `docs: document local usage and repo conventions`

## Task 9.2 — End-to-end link test

```pwsh
cd E:\dev\typescript\webkit
bun install
cd packages\cli
bun link

cd $env:TEMP
Remove-Item -Recurse -Force webkit-e2e -ErrorAction SilentlyContinue
webkit create webkit-e2e --preset hybrid --yes --no-install
cd webkit-e2e
bun install
bun run build
```

Then per-app checks:

- `apps/public`: `bun run check`
- `apps/private`: `bun run build`, `bun run typecheck`
- `apps/api`: `bun run type-check`, `bun run build`

**Commit:** `test: verify the linked CLI end to end`

## Task 9.3 — Final pass

```pwsh
cd E:\dev\typescript\webkit
bun install
bun run typecheck
cd packages\cli
bun link
bun test
cd ..\..
bun run verify
```

Definition of done:

- `bun run typecheck` clean.
- `bun test` green.
- `bun run verify` 10/10.
- `webkit create` from an external directory works for all five presets.
- Guard reports zero violations for every preset.
- No `https://` in generated source except localhost and the SVG namespace.
- No `@neondatabase/serverless`, `nodemailer`, `@scalar/hono-api-reference`, `@fontsource`.
- Astro/Turbo telemetry disabled; Vite+ verified or dropped.

---

# Spikes (do these before the dependent tasks)

## S1 — Vite+ config and telemetry (before Task 6.2)

Commands in Task 6.2. Outputs:

- exact `defineConfig` import path;
- exact root `vite.config.ts`;
- exact telemetry opt-out env var, or a decision to drop `vite-plus`.

## S2 — Bun link and `import.meta.dir` (Task 0.3)

Prove the global `webkit` bin runs and that `packagesDir` resolves to the real repo. Fallback: `realpathSync` + a JS bin shim.

## S3 — Bun filter concurrency (before Task 6.1)

Create a temp workspace with two packages whose `dev` scripts both print and sleep. Run `bun run --filter '*' dev`. Determine whether both start concurrently.

If Bun runs them sequentially (the second never starts), replace the `none` root `dev` script with a local `scripts/dev.ts`:

```ts
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const candidates = ["apps/public", "apps/private", "apps/api"];
const apps = candidates.filter((app) => existsSync(resolve(process.cwd(), app)));

const children = apps.map((app) =>
  Bun.spawn(["bun", "run", "dev"], {
    cwd: resolve(process.cwd(), app),
    stdout: "inherit",
    stderr: "inherit",
  }),
);

const shutdown = () => {
  for (const child of children) child.kill();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await Promise.all(children.map((child) => child.exited));
```

If this path is needed, `renderRootPackageJson` emits `scripts/dev.ts` and `planProject` writes it (add it to the root files in Task 6.4). Record the outcome at the top of Task 6.1.

## S4 — Node runtime script (before Task 5.2)

Create a temp Node 20 project with `tsx` and verify:

```pwsh
node --watch --env-file=.env.development --import tsx src/index.ts
```

If `--env-file` or `--import` is unsupported on the installed Node, use `tsx watch --env-file=.env.development src/index.ts` (tsx supports `--env-file`) and record the exact script.

---

# Appendix A — Rule tables

## A.1 Derivation

```
appCount = clients.length + (server === "none" ? 0 : 1)
layout   = appCount >= 2 ? "monorepo" : "single"
```

## A.2 App identity

| Selection | Monorepo dir   | Single dir | Monorepo pkg    | Port |
| --------- | -------------- | ---------- | --------------- | ---- |
| Astro     | `apps/public`  | `.`        | `@slug/public`  | 4321 |
| TanStack  | `apps/private` | `.`        | `@slug/private` | 5173 |
| Hono      | `apps/api`     | `.`        | `@slug/api`     | 3000 |

Single package name is `slug`.

## A.3 Rules

| #   | Rule                        | Result                           |
| --- | --------------------------- | -------------------------------- |
| 1   | clients empty + server none | error                            |
| 2   | clients empty               | server none not offered          |
| 3   | server none                 | db/auth none, hidden             |
| 4   | auth better-auth            | db postgres                      |
| 5   | db none                     | auth none                        |
| 6   | appCount ≥ 2                | monorepo                         |
| 7   | appCount = 1                | single                           |
| 8   | JS prompt                   | red message, continue TS         |
| 9   | JS flag                     | red message, continue TS, exit 0 |
| 10  | coming-soon prompt          | red message, re-prompt           |
| 11  | coming-soon flag            | red message, exit 1              |
| 12  | non-empty target            | refuse unless `--force`          |
| 13  | invalid name                | error                            |
| 14  | auth flag + db none         | force postgres, notice           |
| 15  | server none + db flag       | force db none, notice            |

## A.4 Presets

| Preset    | clients                 | server | db       | auth        | layout   |
| --------- | ----------------------- | ------ | -------- | ----------- | -------- |
| site      | astro                   | none   | none     | none        | single   |
| app       | tanstack-router         | none   | none     | none        | single   |
| api       | none                    | hono   | postgres | better-auth | single   |
| fullstack | tanstack-router         | hono   | postgres | better-auth | monorepo |
| hybrid    | astro + tanstack-router | hono   | postgres | better-auth | monorepo |

---

# Appendix B — Renderer contract

```ts
type RenderInput = {
  ctx: RenderContext;
  app: AppSpec;
  pkg: PackageJson;
  helpers: RenderHelpers;
};

type Renderer = (input: RenderInput) => string | null | Promise<string | null>;
```

- `null` means "do not write this file" (used for frontend `.env.example` when there is no server).
- Renderers are pure: same input → same output.
- Renderers receive the source `package.json` so dependency versions never drift.
- Renderers receive `helpers` from the CLI; they never import CLI runtime code.
- Renderers must not read the network or spawn processes.
- Renderers must not include `https://` except `http://localhost`.
- HTML/TSX interpolation must be escaped: `helpers.escapeHtml` for HTML, `JSON.stringify` for JSX text expressions.

---

# Appendix C — Verify matrix

| #   | Case                  | Flags                                                                                     | Checks                                                          |
| --- | --------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1   | site                  | `--preset site`                                                                           | Astro check + build                                             |
| 2   | app                   | `--preset app`                                                                            | TanStack build + typecheck                                      |
| 3   | api                   | `--preset api`                                                                            | Hono type-check + build                                         |
| 4   | api-bare-node         | `--clients none --server hono --db none --auth none --runtime node`                       | Hono type-check + build; manual `bun run dev` + `/health` smoke |
| 5   | astro-api-turbo       | `--clients astro --server hono --db none --auth none --monorepo-tool turborepo`           | root build + Astro check + Hono type-check/build                |
| 6   | tanstack-api-viteplus | `--clients tanstack-router --server hono --db none --auth none --monorepo-tool vite-plus` | root build + TanStack build/typecheck + Hono type-check/build   |
| 7   | hybrid-none           | `--preset hybrid --monorepo-tool none`                                                    | root build + all app checks                                     |
| 8   | tanstack-api-bare     | `--clients tanstack-router --server hono --db none --auth none --monorepo-tool none`      | root build + TanStack + Hono checks                             |
| 9   | api-db-only           | `--clients none --server hono --db postgres --auth none`                                  | Hono type-check + build                                         |
| 10  | two-clients-no-server | `--clients astro,tanstack-router --server none --monorepo-tool none`                      | root build + Astro check + TanStack build/typecheck             |

Every case: `--yes --no-install` at create time, then `bun install`, then checks, then `scanProject`.

---

# Appendix D — Commit sequence

Chronological; commit after each task.

- `chore: bootstrap webkit monorepo with local kit copies`
- `chore(cli): add installable webkit skeleton`
- `chore(cli): verify global bun link`
- `fix(tanstack-router): use local system fonts and drop remote config`
- `fix(hono): use local postgres via pg instead of neon`
- `fix(hono): write auth emails locally instead of google smtp`
- `fix(hono): serve a local api docs page without a cdn`
- `fix(hono): separate cors origins from auth and drop deploy config`
- `fix(hono): remove external links from email templates`
- `feat(hono): add a minimal example route for feature-free builds`
- `feat(astro): scaffold a minimal local astro site`
- `feat(astro): add home and about pages`
- `feat(astro): add a local markdown blog collection`
- `feat(cli): add option and manifest types`
- `feat(cli): add option catalog and presets`
- `feat(cli): normalize and validate project names`
- `feat(cli): resolve options into a validated selection`
- `feat(cli): add local messages and exit handling`
- `feat(cli): load and validate kit manifests`
- `feat(cli): select kit files from manifest rules`
- `feat(kits): add composition manifests`
- `test(cli): assert manifests cover every kit file`
- `feat(cli): add shared package.json render helpers`
- `feat(hono): add feature-aware renderers`
- `feat(kits): add frontend package and env renderers`
- `test(cli): verify renderer contract`
- `feat(cli): render root package and gitignore`
- `feat(cli): render monorepo task-runner config`
- `feat(cli): render project readme and agent guide`
- `feat(cli): compose kit files and render project trees`
- `feat(cli): support dry-run project planning`
- `feat(cli): add interactive prompts with local-only guards`
- `feat(cli): parse presets and flags with rule enforcement`
- `feat(cli): create projects with summary and confirmation`
- `feat(cli): optionally install dependencies and init git`
- `test(cli): add create and spawn integration tests`
- `feat(cli): add a no-remote-reference guard`
- `test: add the local verification matrix`
- `test: verify builds with the network disconnected`
- `docs: document local usage and repo conventions`
- `test: verify the linked CLI end to end`
