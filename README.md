# webkit

A personal, local-only project generator. `webkit` copies a hand-maintained starter kit (or a
combination of kits) into a new project and rewrites the pieces that depend on your choices.

It exists so a new web project starts from the same known-good Astro site, TanStack dashboard,
and Hono API — with no remote templates, no CDN references, and no hosted services baked in.

## Source layout

```
packages/
  cli/               the generator: options, prompts, manifests, renderers, guard
  astro/             Astro public-site kit (home, about, local markdown blog)
  tanstack-router/   TanStack Router private-dashboard kit
  hono/              Hono API kit (REST, local Postgres, Better Auth)
docs/
  design.md          approved design spec
  implementation.md  implementation plan (tasks, renderer contract, verify matrix)
scripts/
  verify.ts          the ten-case local verification matrix
```

Each kit owns a `kit.manifest.json` that maps every file in the kit to a selection rule and,
where needed, a renderer under `packages/*/render/`. Files not listed in the manifest are never
copied; the manifest coverage test fails when a kit file has no rule.

## Requirements

- [Bun](https://bun.sh) 1.4+
- Git (only if you pass `--git`)
- A local PostgreSQL server (only for projects generated with `--db postgres`)

## Install the CLI

```sh
cd E:\dev\typescript\webkit
bun install
bun link
```

`bun link` registers the `webkit` command globally. After changing the CLI, run it again.

## Create a project

```sh
webkit create my-site
```

The interactive prompts ask for clients, server, runtime, language, API style, database, auth,
and monorepo tool. For scripted use, pass flags and `--yes`:

```sh
webkit create my-site --preset site --yes
webkit create my-app  --preset app  --yes --no-install
webkit create my-api  --preset api  --yes --no-install
```

### Presets

| Preset      | Clients                          | Server | Database | Auth        |
| ----------- | -------------------------------- | ------ | -------- | ----------- |
| `site`      | Astro                            | none   | none     | none        |
| `app`       | TanStack Router                  | none   | none     | none        |
| `api`       | none                             | Hono   | postgres | better-auth |
| `fullstack` | TanStack Router                  | Hono   | postgres | better-auth |
| `hybrid`    | Astro + TanStack Router          | Hono   | postgres | better-auth |

Presets can be overridden per option, e.g.:

```sh
webkit create my-api --preset api --db none --auth none --runtime node --yes
webkit create my-stack --preset hybrid --monorepo-tool turborepo --yes
webkit create docs-plus-app --clients astro,tanstack-router --server none --yes
```

Useful flags: `--clients <list>`, `--server <hono|none>`, `--runtime <bun|node>`, `--lang <ts>`,
`--api rest`, `--db <postgres|none>`, `--auth <better-auth|none>`,
`--monorepo-tool <none|turborepo|vite-plus>`, `--install`, `--git`, `--force`, `--dry-run`,
`--yes`, `--no-install`, `--no-git`.

`--dry-run` prints the file plan without writing anything.

### Layout rules

- No clients + one server → single project.
- One app → single project.
- Two or more apps → monorepo (`apps/public`, `apps/private`, `apps/api`).
- `db none` and `auth none` leave no files, imports, env vars, dependencies, or scripts behind.
- JavaScript is not supported: the CLI prints `Wrong answer, using TypeScript instead` and
  continues with TypeScript.

## Verify

```sh
bun test          # unit and integration tests
bun run typecheck # tsc over the CLI and scripts
bun run verify    # ten-case matrix: create → install → build → guard
```

`bun run verify` creates a project per case in a temporary directory, installs it, runs the
kit's own checks, and scans the result for remote references. Failed cases are kept in the temp
directory and their path is printed.

## Local-only rule

This repository and every generated project must stay local:

- No remote templates, fonts, CDN scripts, hosted databases, SMTP providers, or telemetry.
- `bun install` is the only network operation allowed.
- `localhost` URLs and the SVG namespace (`http://www.w3.org/2000/svg`) are allowed.
- `packages/cli/src/guard.ts` enforces this for generated projects; the verify matrix runs it on
  every case.

There are no publish or deploy instructions here on purpose — these projects are not published
from this repo.
