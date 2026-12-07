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
