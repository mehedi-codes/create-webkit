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

export type Draft = {
  name?: string;
  clients?: ClientId[];
  server?: ServerId;
  runtime?: RuntimeId;
  language?: "typescript" | "javascript";
  api?: ApiId;
  db?: DbId;
  auth?: AuthId;
  monorepoTool?: MonorepoTool;
};

export type FinalizeResult = {
  selection: Selection;
  notices: string[];
  warnings: string[];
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
  description?: string;
  homepage?: string;
  repository?: string;
  bugs?: string;
  funding?: string;
  packageManager?: string;
  workspaces?: string[];
};

export type GuardResult = { ok: boolean; violations: string[] };

export * from "./schemas.js";
