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

  const appUrl =
    privateApp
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
