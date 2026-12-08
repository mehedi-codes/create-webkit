# webkit — agent context

Personal, local-only CLI that scaffolds frontend/backend/fullstack projects from the starter kits
kept in this repo. `docs/design.md` is the approved spec; `docs/implementation.md` is the plan and
the authority for task order, renderer contracts, and the verify matrix.

## Layout

- `packages/cli/` — the `webkit` CLI: option catalog, prompts, presets, manifests, file
  selection, renderers, writer, local-only guard.
- `packages/astro/` — Astro public-site kit (`site` preset). Local fonts/assets only.
- `packages/tanstack-router/` — TanStack Router private-dashboard kit (`app` preset).
- `packages/hono/` — Hono API kit. Local Postgres via `pg`, Better Auth, local API docs page.
- `docs/` — spec and implementation plan.
- `scripts/verify.ts` — ten-case create → install → build → guard matrix.
- `.superpowers/` — ignored agent scratch; never commit it.

## Commands

```sh
bun install
bun link                 # run in packages/cli to expose `webkit`
bun test                 # CLI unit + spawn integration tests
bun run typecheck        # tsc over CLI and scripts
bun run verify           # full ten-case matrix (slow: installs per case)
```

Keep `bun test` and `bun run typecheck` green before every commit. `bun run verify` is the gate for
release-sized changes; a failing case keeps its temp directory and prints the path.

## Repo conventions

- Bun only. No npm/pnpm/yarn scripts, no Node-only APIs where a Bun/`node:` equivalent is portable.
- TypeScript only, ESM, `.js` extensions on relative imports (the CLI's TS config resolves them).
- Windows-first: build paths with `node:path`, write temp files under `os.tmpdir()`, never
  hardcode `/` separators.
- Red user-facing errors go to **stdout** (`console.log(pc.red(...))`); yellow notices go to
  **stderr**. Spawn tests assert on stdout text.
- Tests use `bun:test`, create temp dirs with `mkdtemp`, and clean them in `afterEach`.
- Commit style follows Appendix D of `docs/implementation.md`.

## Kit tooling boundaries

Each kit keeps its own toolchain; do not unify them:

- `packages/hono` — Biome (lint + format), `bun run type-check`.
- `packages/tanstack-router` — oxlint + oxfmt (`lint`, `fmt`, `fmt:check`), `tsc -b` typecheck.
- `packages/astro` — `astro check` + `astro build`, pinned to TypeScript 6.
- `packages/cli` — no formatter/linter configured; match the surrounding style.

## Manifest rule

Every file shipped by a kit must be covered by a rule in that kit's `kit.manifest.json`. Adding a
kit file without a manifest rule is a bug: the coverage test
(`packages/cli/test/manifest.test.ts`, "covers every kit file") will fail. When you add a file,
add its rule in the same commit; when you delete one, remove the rule. Rendered files (e.g.
`package.json`, env, README) map to renderers under `packages/*/render/` and are exempt from
copying.

## Local-only rule (non-negotiable)

1. No remote templates, fonts, CDN scripts, hosted DBs, SMTP, telemetry, deploy configs, or
   publish metadata. `bun install` is the only network operation allowed.
2. Generated projects may not contain `https://` URLs except `localhost`/loopback and the SVG
   namespace `http://www.w3.org/2000/svg`.
3. `packages/cli/src/guard.ts` enforces this; `bun run verify` scans every case. Do not weaken the
   guard to make a case pass — remove the remote reference instead.
4. `db=none` / `auth=none` must leave no files, imports, env vars, dependencies, or scripts for
   that feature.

## Gotchas

- Do not run `bun create astro`; the Astro kit is hand-built.
- A fresh TanStack clone needs one `build`/`dev` run before `tsc` because the route tree is
  generated into `generated/routes.ts`.
- Astro and Turbo telemetry are disabled with env vars in scripts
  (`ASTRO_TELEMETRY_DISABLED`, `TURBO_TELEMETRY_DISABLED`); the guard must not flag the word
  `telemetry`.
