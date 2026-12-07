# Typescript API Kit — Agent Guide

## Commands
- `bun run dev` — dev server with watch (note: `bun`, not `npm`/`node`)
- `bun run type-check` — TypeScript check only (no emit)
- `bun run fix` — Biome lint + format (run before `type-check`)
- `bun run build` — `tsc -p tsconfig.build.json && tsc-alias -p tsconfig.build.json`
- `bun run db:push` — push schema to DB (primary deploy, not migrations)
- `bun run db:generate` — generate migration files
- `bun run db:seed` — seed 2 test users (alice/bob, password: `password123`)
- `bun run db:auth` — regenerate `src/modules/auth/auth.schema.ts` from Better Auth config
- `bun run lint` / `bun run format` — Biome lint / format separately

## TypeScript & imports
- `@/` alias → `./src/*`. All imports use `.js` extension (e.g. `@/config/env.js`)
- `verbatimModuleSyntax: true` — must use `import type`/`export type` for type-only imports
- `strict: true`. `allowImportingTsExtensions: true`

## Module convention (4 files per domain)
```
module/
├── module.schema.ts       Drizzle table
├── module.validator.ts    Zod schemas + types
├── module.service.ts      Business logic (scoped to userId)
└── module.api.ts          OpenAPI routes + handlers
```
- Drizzle schemas must be in `src/modules/**/*.schema.ts` (drizzle.config.ts glob)
- See `src/modules/example/` for reference

## Auth
- Better Auth at `/api/v1/auth/*` — handled via `auth.handler(c.req.raw)`
- Auth schema is **auto-generated** — do not hand-edit it. Regenerate with `db:auth`
- Protect routes with `verifyAuth()` middleware → `c.var.user`, `c.var.session`
- OpenAPI spec merges app routes + auth spec at `/api/v1/openapi.json`

## Env & config
- Env file: `.env.development` (loaded via `bun --env-file=.env.development`)
- `NODE_ENV` controls which `.env.${NODE_ENV}` file is loaded
- Mandatory vars: `DATABASE_URL`, `BETTER_AUTH_SECRET` (min 32 chars)
- App bindings type in `src/types/index.ts` — Variables: `{ logger, db, user, session }`

## Response convention
All API responses follow `{ success: boolean, message: string, data: T | null }` via `sendResponse()` in `src/utils/response.ts`

## Biome quirks
- `noFloatingPromises: "error"` — always await or `.catch()` promises
- `useFilenamingConvention: ["kebab-case", "camelCase", "PascalCase", "export"]`
- `noUnusedImports: "off"` — unused imports allowed during dev
- `useSortedKeys` enabled for JS/TS, disabled for JSON files
- No Prettier or ESLint — Biome does both

## No tests
No test framework is configured. No test files exist anywhere in the repo.

## No pre-commit hooks
No Husky, lint-staged, or git hooks configured.

## Deploy
- Render via `render.yaml` blueprint (health check at `/health`)
- Build: `bun install --ignore-scripts && bun run build`
- No CI/CD config in repo
