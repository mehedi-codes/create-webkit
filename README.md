# webkit

webkit is a local CLI that creates new web projects from templates in this repository. It can scaffold an Astro site, a TanStack Router app, a Hono API, or a small monorepo that combines them.

The generated output uses local files only. No remote templates, no CDN assets, and no hosted services are baked in. The only network step is `bun install` when you choose to install dependencies.

> [!NOTE]
> This project is personal and local-only. It is meant to be run from this repository, not published as a package.

## What it can generate

| Preset | What you get |
| --- | --- |
| `site` | Astro site |
| `app` | TanStack Router app |
| `api` | Hono API (Postgres + Better Auth by default) |
| `fullstack` | TanStack Router app + Hono API |
| `hybrid` | Astro site + TanStack Router app + Hono API |

You can start from a preset and override individual options.

## Requirements

- [Bun](https://bun.sh) 1.4 or newer
- Git, only if you want `webkit` to run `git init`
- A local PostgreSQL server, only for projects created with `--db postgres`

## Install

Run these commands from the repository root:

```sh
bun install
bun link
```

`bun link` registers the `webkit` command on your machine. Run it again after you change the CLI.

If you do not want to link the command, you can run it directly:

```sh
bun run webkit -- --help
```

## Use

### Create a project

Interactive mode asks for the missing choices:

```sh
webkit create my-site
```

For a non-interactive run, pass the options you want and `--yes`:

```sh
webkit create my-site --preset site --yes
webkit create my-app --preset app --yes --no-install
webkit create my-api --preset api --yes --no-install
```

The project is created in a new folder named after your project (for example `./my-site`).

### Common examples

```sh
# API without a database or auth, running on Node
webkit create my-api --preset api --db none --auth none --runtime node --yes

# Hybrid monorepo with Turborepo
webkit create my-stack --preset hybrid --monorepo-tool turborepo --yes

# Two frontends, no server
webkit create docs-plus-app --clients astro,tanstack-router --server none --yes

# Preview the plan without writing files
webkit create my-site --preset site --dry-run --yes
```

### Options

| Flag | Values | Notes |
| --- | --- | --- |
| `--preset` | `site`, `app`, `api`, `fullstack`, `hybrid` | Starting point; flags below can override it |
| `--clients` | `astro`, `tanstack-router`, `none` (comma-separated) | `none` means no frontend apps |
| `--server` | `hono`, `none` | |
| `--runtime` | `bun`, `node` | |
| `--lang` | `ts` | TypeScript only. Passing `js` prints a notice and continues with TypeScript. |
| `--api` | `rest` | |
| `--db` | `postgres`, `none` | |
| `--auth` | `better-auth`, `none` | `better-auth` requires a database |
| `--monorepo-tool` | `none`, `turborepo`, `vite-plus` | |
| `--yes` | | Accept defaults for missing values |
| `--dry-run` | | Show what would be created, write nothing |
| `--install` / `--no-install` | | Run `bun install` in the new project |
| `--git` / `--no-git` | | Run `git init` in the new project |
| `--force` | | Allow writing into an existing non-empty directory |

`--dry-run` prints the file plan and exits without creating files.

### After generation

```sh
cd my-site
bun install
bun run dev
```

For a project with `--db postgres`, create a local PostgreSQL database with the same name as your project slug, copy the generated `.env.example` to `.env.development` (or `.env` for a plain app), then run the database push command shown in the generated `README.md`.

## How generated projects are laid out

- No clients and one server creates a single project.
- One app creates a single project.
- Two or more apps creates a monorepo under `apps/` (`apps/public`, `apps/private`, `apps/api`).

`db none` and `auth none` remove that feature completely: no leftover files, imports, env vars, dependencies, or scripts.

## Develop this repository

### Setup

```sh
bun install
```

### Common commands

```sh
bun run test          # tests for the CLI and generator
bun run typecheck     # TypeScript check
bun run lint          # oxlint
bun run fmt:check     # formatting check
bun run fmt           # format files
bun run check         # fmt:check + lint + typecheck + test
bun run generate-templates  # rebuild src/templates.generated.ts
bun run verify        # create, install, build, and guard all 10 cases
```

`bun run verify` is slow because it installs and builds generated projects. To rerun one case or do a fast structure check:

```sh
bun run verify -- --list
bun run verify -- site
bun run verify -- --skip-install site
```

### Project layout

```text
apps/
  cli/                     CLI: options, prompts, presets, guard
packages/
  types/                   shared types and schemas
  template-generator/      template engine
    src/generator.ts       builds a VirtualFileTree in memory
    src/fs-writer.ts       writes the tree to disk
    src/template-handlers/ root, frontend, backend handlers and package manifests
    templates/             source template files (.hbs and static files)
scripts/
  verify.ts                end-to-end verification matrix
docs/
  design.md                design spec
  implementation.md        implementation plan and verify matrix
```

### Working on templates

Template source files live under `packages/template-generator/templates/`. The generator embeds them into `packages/template-generator/src/templates.generated.ts`.

After changing a template, regenerate the embedded file:

```sh
bun run generate-templates
```

The test suite fails if the embedded templates do not match the template directory.

Handlers also generate some files directly (for example `package.json`, `.env.example`, `README.md`, `AGENTS.md`, `.gitignore`, and `turbo.json`), so those are changed in handler code, not in `templates/`.

### Local-only guard

`apps/cli/src/guard.ts` scans generated projects for remote URLs and other disallowed references. `bun run verify` runs this guard for every case. If a case fails, the generated project is left in a temp directory and the path is printed.

For more detail, see [docs/design.md](docs/design.md) and [docs/implementation.md](docs/implementation.md).