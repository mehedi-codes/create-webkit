# webkit - agent context

Personal, local-only CLI that scaffolds frontend/backend/fullstack projects from templates kept in
this repo. `docs/design.md` is the approved spec; `docs/implementation.md` is the plan and the
authority for task order, engine contracts, and the verify matrix.

## Layout

- `apps/cli/` - the `webkit` CLI: option catalog, prompts, presets, context resolution, the thin
  `createProject` wrapper, and the local-only guard.
- `packages/types/` - shared domain types (`Selection`, `RenderContext`, `AppSpec`, `PackageJson`,
  `GuardResult`).
- `packages/template-generator/` - the engine:
  - `src/generator.ts` - `generate()` builds a `VirtualFileTree` in a memfs VFS.
  - `src/fs-writer.ts` - `writeTree()` materializes a tree on disk.
  - `src/template-handlers/` - config-driven `root` / `frontend` / `backend` handlers plus
    package-manifest composition.
  - `templates/` - Handlebars (`.hbs`) and static template files, grouped
    `root/`, `frontend/<kit>/`, `backend/<kit>/{base,db,auth,noauth}`.
  - `src/templates.generated.ts` - embedded copy of `templates/`; regenerate after any template
    change.
- `docs/` - spec and implementation plan.
- `scripts/verify.ts` - ten-case create -> install -> build -> guard matrix.
- `.superpowers/` - ignored agent scratch; never commit it.

## Commands

```sh
bun install
bun link                 # run in apps/cli to expose `webkit`
bun test                 # CLI unit + spawn integration tests
bun run typecheck        # tsc over CLI, packages, and scripts
bun run generate-templates  # re-embed packages/template-generator/templates
bun run verify           # full ten-case matrix (slow: installs per case)
```

Keep `bun test` and `bun run typecheck` green before every commit. `bun run verify` is the gate for
release-sized changes; a failing case keeps its temp directory and prints the path.

## Repo conventions

- Bun only. No npm/pnpm/yarn scripts, no Node-only APIs where a Bun/`node:` equivalent is portable.
- TypeScript only, ESM, `.js` extensions on relative imports (the TS config resolves them).
- Windows-first: build paths with `node:path`, write temp files under `os.tmpdir()`, never
  hardcode `/` separators. Template keys always use forward slashes.
- Red user-facing errors go to **stdout** (`console.log(pc.red(...))`); yellow notices go to
  **stderr**. Spawn tests assert on stdout text.
- Tests use `bun:test`, create temp dirs with `mkdtemp`, and clean them in `afterEach`.
- Commit style follows Appendix D of `docs/implementation.md`.

## Template rule

Every file shipped to a generated project must live under
`packages/template-generator/templates/` (or be written by a handler). Adding or editing a template
without re-embedding is a bug: `bun test` (generator test, "match the templates directory") fails.

```sh
bun run generate-templates
```

Rendered files (`package.json`, `.env.example`, `README.md`, `AGENTS.md`, `.gitignore`,
`turbo.json`) are produced by handlers and renderers, so they have no template file.

Handlers select templates by prefix: `frontend/astro`, `frontend/tanstack-router`,
`backend/hono/base`, `backend/hono/db` (postgres only), `backend/hono/auth` (better-auth only),
`backend/hono/noauth` (otherwise). `db=none` / `auth=none` must leave no files, imports, env
vars, dependencies, or scripts for that feature.

## Generated app tooling

Each generated app keeps its own toolchain; do not unify them:

- Hono API - Biome (lint + format), `bun run type-check`.
- TanStack Router app - oxlint + oxfmt (`lint`, `fmt`, `fmt:check`), `tsc -b` typecheck.
- Astro site - `astro check` + `astro build`, pinned to TypeScript 6.
- `apps/cli` - no formatter/linter configured; match the surrounding style.

## Local-only rule (non-negotiable)

1. No remote templates, fonts, CDN scripts, hosted DBs, SMTP, telemetry, deploy configs, or
   publish metadata. `bun install` is the only network operation allowed.
2. Generated projects may not contain `https://` URLs except `localhost`/loopback and the SVG
   namespace `http://www.w3.org/2000/svg`.
3. `apps/cli/src/guard.ts` enforces this; `bun run verify` scans every case. Do not weaken the
   guard to make a case pass - remove the remote reference instead.
4. `db=none` / `auth=none` must leave no files, imports, env vars, dependencies, or scripts for
   that feature.

## Gotchas

- Do not run `bun create astro`; the Astro app is hand-built inside `templates/frontend/astro`.
- A fresh TanStack app needs one `build`/`dev` run before `tsc` because the route tree is generated
  into `generated/routes.ts`.
- Astro and Turbo telemetry are disabled with env vars in scripts
  (`ASTRO_TELEMETRY_DISABLED`, `TURBO_TELEMETRY_DISABLED`); the guard must not flag the word
  `telemetry`.
- Template keys are case-sensitive and use `/`; filenames that must start with a dot are stored
  with their real name (e.g. `.env.example.hbs`, `.oxlintrc.json`).
