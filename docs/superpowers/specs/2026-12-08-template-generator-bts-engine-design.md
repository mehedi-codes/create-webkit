# Webkit Template-Generator Restructure (BTS-Style Engine)

**Date:** 2026-12-08
**Status:** Implemented (2026-12-09) — engine, templates, CLI wiring, and tests landed
**Scope:** Architectural refactor of generation internals; preserve `create-webkit` CLI behavior

## Goal

Restructure `webkit` to mirror `create-better-t-stack` for exactly two workspace packages: `packages/types` and `packages/template-generator`. `apps/cli` remains the user-facing `create-webkit` CLI but becomes a thin consumer of those packages. The template-generation process becomes a literal, config-driven bts-style engine.

## Confirmed Decisions

- Add only `packages/types` (`@webkit/types`) and `packages/template-generator` (`@webkit/template-generator`) as the new package split.
- Use the literal bts generation mechanism: config-driven handlers select template parts, templates are rendered into a memfs `VirtualFileSystem`, `generate()` returns a `VirtualFileTree`, and `writeTree()` writes it to disk.
- Templates use bts-style `.hbs` parts for dynamic text, static files as-is, binary handling, filename transforms, and an embedded template map (`templates.generated.*`) produced by a generate script.
- Selection is config-driven in code (handlers/processors), not manifest-rule driven.
- Template source-of-truth lives in `packages/template-generator/templates/`.
- `packages/astro`, `packages/hono`, and `packages/tanstack-router` are removed as workspace kit packages; their current source is converted/migrated into template-generator templates.
- End state for `packages/`: only `types` and `template-generator`.

## Non-Goals

- No change to the user-facing product name/command: `create-webkit`.
- No adoption of create-better-t-stack’s option/domain model (its frontend/backend/db/api option set). Webkit keeps its own domain/options.
- No new kit packages and no unrelated CLI feature work.
- No weakening of local-only/guard rules or the verify matrix to make refactor pass.

## Current State (context)

- The worktree already contains uncommitted `create-webkit` migration and audit-fix changes; `bun test`, `bun run typecheck`, and `bun run verify` were green for that state.
- A rough `packages/types` / `packages/template-generator` scaffold was created during exploration; it is **not** this approved bts-mechanism design and must be discarded/reworked during implementation.
- Current generation flow: `apps/cli/src/resolve.ts` builds a context, `compose.ts`/`manifest.ts` select kit files by `kit.manifest.json` rules, `packages/*/render/*.ts` render dynamic files, and `fs.ts` writes the plan. Kits live in `packages/astro|hono|tanstack-router`.

## Design

### 1. Package structure and responsibilities

#### `packages/types` (`@webkit/types`, private workspace package)

- Source of truth for webkit domain types/schemas/constants.
- Owns option/value types (`ClientId`, `ServerId`, `DbId`, `AuthId`, `RuntimeId`, `ApiId`, `Layout`, `MonorepoTool`, etc.), config/selection types (`Draft`/selection/result, resolved app spec, render/generator context), and generator option/result types.
- Owns Zod schemas for config/option validation (bts-style role), exported for CLI and template-generator.
- Replaces `apps/cli/src/types.ts`; CLI/tests import from `@webkit/types`.

#### `packages/template-generator` (`@webkit/template-generator`, private workspace package)

- Bts-style engine core:
  - `core/virtual-fs` (memfs-backed VFS) for building output trees.
  - template reader/embedded-template loading (`templates.generated.*` / template map + generate script).
  - template processor: Handlebars `.hbs` rendering with config context, filename transforms (`.hbs` stripping, `_gitignore` etc.), binary handling.
  - `generate(config/options) -> VirtualFileTree` (or `Result`-style equivalent, matching bts shape where practical).
  - `writeTree(tree, destDir)` fs writer to materialize the virtual tree (plus safe write/error handling).
- Webkit-specific generation logic:
  - `template-handlers/` (config-driven selection/composition).
  - processors/post-process helpers for composed outputs where programmatic generation is clearer (package.json/env/readme/agents/root configs), following bts’s “templates + processors” pattern.
- Exports consumed by CLI: `generate`, `writeTree` (and any small helper exports needed by tests/CLI).

#### `apps/cli` (thin consumer)

- Keeps command/flag/prompt UX (`create-webkit`).
- Resolves args/presets/prompts/defaults into a validated webkit config (`@webkit/types`).
- Calls `generate()` then `writeTree()`; then runs existing install/git/summary/guard-adjacent behavior as applicable.
- Contains no template-selection logic.

#### Template source location

- `packages/template-generator/templates/` holds template parts:
  - `frontend/astro/`
  - `frontend/tanstack-router/`
  - `backend/hono/`
  - `root/` (shared/root/monorepo pieces as needed)

### 2. Config-driven generation flow

#### Config

The generator input is a validated webkit config (from `@webkit/types`), e.g.:

- identity: `projectName` / `slug`
- selection: `clients`, `server`, `db`, `auth`, `runtime`, `api`, `layout`, `monorepoTool`
- resolved app/output context: app specs (id, dest dir, package name, port), `apiUrl`/`appUrl`/origins, derived flags

CLI resolution/validation rules remain behavior-compatible with current webkit rules (including `db` defaulting/constraints implied by `auth`/server choices, single-vs-monorepo layout, preset handling).

#### Engine flow

1. Load templates as a `Map<string,string>` (embedded templates by default; template reader supports source loading for generation/dev).
2. Create memfs `VirtualFileSystem`.
3. Run config-driven handlers/processors in deterministic order:
   - root/base output
   - frontend handlers
   - backend handler
   - feature handlers (db/auth/runtime/api/docs/monorepo) / conditional composition
   - post-process/package/readme/env/agents/gitignore normalization as needed
4. Return a `VirtualFileTree` (`root`, `fileCount`, `directoryCount`, `config`).
5. CLI/materializer calls `writeTree(tree, destDir)`.

#### Selection model (bts-style)

- `processFrontendTemplates(vfs, templates, config)`:
  - `astro` selected => render/copy `frontend/astro` to astro destination (`.` single, `apps/public` monorepo).
  - `tanstack-router` selected => render/copy `frontend/tanstack-router` to destination (`.` single, `apps/private` monorepo).
  - no frontend selected => none.
- `processBackendTemplates(vfs, templates, config)`:
  - `server === "hono"` => render/copy `backend/hono` (base + selected feature parts) to API destination (`.` single, `apps/api` monorepo).
  - `server === "none"` => none.
- Feature selection is handler/processor driven by config:
  - `db === "postgres"` includes db schema/client/migration templates/blocks; `db === "none"` excludes them.
  - `auth === "better-auth"` includes auth templates/blocks; `auth === "none"` excludes them.
  - runtime (`bun`/`node`) selects runtime-specific scripts/templates/blocks.
  - `layout`/`monorepoTool` select root workspace/turbo/vite-plus/none outputs.
- No `kit.manifest.json` `when/unless` rule engine.

### 3. Template layout and conversion

#### Template layout

Inside `packages/template-generator/templates/`:

- `frontend/astro/**`
- `frontend/tanstack-router/**`
- `backend/hono/**` (split by base/feature/runtime as needed)
- `root/**` (shared/root templates)

Prefix names are handler-owned (bts pattern).

#### Conversion rules

- Static unchanged files: copy as-is.
- Dynamic text files: `*.hbs`, rendered with Handlebars context = webkit config (plus derived helpers/partials as needed).
- Binary files: preserved via bts-style binary handling (marker/embedded binary source).
- Filename transforms: `.hbs` removed; `_gitignore` -> `.gitignore` (and other bts-style renames only where needed).
- File-level conditionals (replaces manifest `when/unless`): represented by handler-selected prefixes/subtrees (e.g. `backend/hono/base`, `backend/hono/db-postgres`, `backend/hono/auth-better-auth`, runtime-specific parts) or equivalent explicit handler logic.
- Content-level conditionals (replaces `render/*.ts`): Handlebars conditionals/helpers (`eq`, `ne`, `and`, `or`, `includes`) for most files; small post-processors for outputs that are materially clearer to compose programmatically (e.g. root/package.json or merged JSON), consistent with bts using both templates and processors.

#### Embedded template generation

- A script (e.g. `packages/template-generator/scripts/generate-templates.ts`) scans template sources and emits embedded template data (`src/templates.generated.ts`, and precompiled/partial data if used) so generation works from embedded data.
- Template reader resolves embedded/templates for build/test/runtime use.

#### Removed/replaced artifacts

- `packages/astro/`, `packages/hono/`, `packages/tanstack-router/` package dirs removed.
- `kit.manifest.json` files and `packages/*/render/*.ts` render modules removed.
- Manifest/renderer-specific compose logic in CLI replaced by generator engine API.

### 4. Testing, guard, verify, and migration

#### Dirty-worktree handling

- Preserve existing intentional uncommitted `create-webkit` migration/audit-fix changes.
- Discard/rework the rough exploratory `types`/`template-generator` scaffold so the implementation matches this spec (do not build on the wrong mechanism).

#### Parity gates

- `bun test` and `bun run typecheck` pass before commits.
- `bun run verify` (10-case matrix, install/build/guard) passes as acceptance gate.
- Local-only guard remains enforced: no remote refs except localhost/loopback and SVG namespace; `bun install` is the only allowed network operation.
- `db=none` / `auth=none` produce no residual files/imports/env/deps/scripts.

#### Test strategy

- Replace manifest coverage tests with template-generator tests:
  - template source coverage / generation script integrity,
  - `generate()` output parity for representative configs (site/app/api/api-bare-node/api-db-only/monorepo variants),
  - conditional absence/presence (db/auth/runtime/layout/monorepo tool).
- Port compose/render/root/create tests to the new generator API while preserving behavioral assertions.
- Keep `cli`, `guard`, `options`, `resolve`, `slug` tests (update imports/wiring as needed).

#### Implementation order (risk-controlled)

1. Clean up rough scaffold; establish `@webkit/types` + `@webkit/template-generator` package shells/exports.
2. Implement bts-style engine core (VFS, template processor/reader, embedded generation, `generate`/`writeTree`).
3. Convert/migrate hono templates + handler (highest conditional complexity) and port tests.
4. Convert tanstack-router and astro templates/handlers.
5. Implement root/monorepo composition and CLI wiring.
6. Remove old kit packages/manifest-render code/tests; update docs/rules.
7. Run `bun test`, `bun run typecheck`, `bun run verify`.

#### Risks and mitigations

- **Conditional parity drift (highest):** port existing assertions and require full 10-case verify matrix.
- **Embedded template drift:** deterministic generate script + tests.
- **Windows path issues:** `node:path`/pathe-safe joins, temp dirs under approved temp location.
- **Dirty mixed worktree:** explicit cleanup before implementation; preserve intentional migration changes.

## Acceptance Criteria

- `packages/` contains only `types` and `template-generator` (plus no removed kit dirs).
- `packages/astro`, `packages/hono`, `packages/tanstack-router` no longer exist.
- `apps/cli` uses `@webkit/types` and `@webkit/template-generator` and contains no manifest/render-module selection engine.
- Generation is config-driven and uses bts-style VFS + `.hbs` + embedded templates + `generate()`/`writeTree()` flow.
- Generated outputs for the existing supported cases remain behaviorally equivalent (notably the 10 verify-matrix cases).
- `bun test`, `bun run typecheck`, and `bun run verify` pass.
- Local-only guard passes with no forbidden remote references.
