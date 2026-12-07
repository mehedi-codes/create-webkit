# webkit — agent context

Personal CLI that scaffolds frontend/backend/fullstack starter projects from local kit packages.
Everything runs locally; the only network operation allowed is `bun install` from the registry.

## Where things are

- `docs/design.md` — approved design spec (source of truth).
- `docs/implementation.md` — full implementation plan (M0–M9, tasks, renderer contract, verify matrix).
- `packages/cli/` — the CLI package (in progress: only `package.json` + `tsconfig.json` exist).
- `packages/hono/` — copy of `E:\dev\typescript\ts-api-kit` (renamed). Still contains files the plan deletes.
- `packages/tanstack-router/` — copy of `E:\dev\typescript\private-web-kit` (renamed). Still contains files the plan deletes.
- `packages/astro/` — does not exist yet; must be built by hand (do NOT run `bun create astro`; it downloads a template).

## Non-negotiable rules

1. Local-only. No remote templates, fonts, CDN scripts, hosted DBs, SMTP, telemetry, deploy configs, or publish metadata. Only `bun install` may use the network.
2. TypeScript only. Choosing `javascript` prints red `Wrong answer, using TypeScript instead` and continues as TS.
3. One app → single project; two or more → monorepo.
4. `db=none` / `auth=none` must leave no files, imports, env vars, dependencies, or scripts.
5. No CMS, no shared package, no API client package.

## Current state / next steps

- M0 bootstrap is partial: root `package.json`, `.gitignore`, `docs/`, `scripts/` exist; `packages/cli` is a skeleton.
- Implement the CLI per `docs/implementation.md` starting at M0 Task 0.2 (fill in `packages/cli/src`).
- Build `packages/astro` (M2), add renderers to all three kits (M5–M6), then the 10-case verify matrix (M8).
- Clean the copied kits per Tasks 1.1–1.8 (remove `README.md`, `AGENTS.md`, `opencode.json`, `netlify.toml`, `render.yaml`, `DEPLOY.md`, Google Fonts, Neon, nodemailer, Scalar CDN, GitHub issue URLs).
