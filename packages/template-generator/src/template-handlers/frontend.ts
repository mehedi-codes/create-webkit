import type { RenderContext } from "@webkit/types";

import type { VirtualFileSystem } from "../core/virtual-fs.js";
import type { TemplateData } from "../types.js";
import { basePackageJson, basePackageManifests, stableJson } from "./base-manifests.js";
import { processTemplatesFromPrefix, writeText } from "./utils.js";

const appDest = (ctx: RenderContext, appId: "astro" | "tanstack-router") => {
  const app = ctx.apps.find((entry) => entry.id === appId);
  return app?.dir === "." ? "" : (app?.dir ?? "");
};

const renderAstroEnv = (ctx: RenderContext) => {
  if (ctx.server === "none") return null;
  return `PUBLIC_API_URL="${ctx.apiUrl}"\n`;
};

const renderTanstackEnv = (ctx: RenderContext) => {
  if (ctx.server === "none") return null;
  return `VITE_API_BASE="${ctx.apiUrl}"\n`;
};

export const processFrontendTemplates = async (
  vfs: VirtualFileSystem,
  templates: TemplateData,
  config: RenderContext,
): Promise<void> => {
  if (config.clients.includes("astro")) {
    const dest = appDest(config, "astro");
    processTemplatesFromPrefix(vfs, templates, "frontend/astro", dest, config);
    const app = config.apps.find((entry) => entry.id === "astro");
    const pkg = basePackageJson(basePackageManifests.astro, app?.pkgName ?? config.slug);
    writeText(vfs, dest ? `${dest}/package.json` : "package.json", stableJson(pkg));
    const env = renderAstroEnv(config);
    if (env) writeText(vfs, dest ? `${dest}/.env.example` : ".env.example", env);
  }

  if (config.clients.includes("tanstack-router")) {
    const dest = appDest(config, "tanstack-router");
    processTemplatesFromPrefix(vfs, templates, "frontend/tanstack-router", dest, config);
    const app = config.apps.find((entry) => entry.id === "tanstack-router");
    const pkg = basePackageJson(
      basePackageManifests["tanstack-router"],
      app?.pkgName ?? config.slug,
    );
    writeText(vfs, dest ? `${dest}/package.json` : "package.json", stableJson(pkg));
    const env = renderTanstackEnv(config);
    if (env) writeText(vfs, dest ? `${dest}/.env.example` : ".env.example", env);
  }
};
