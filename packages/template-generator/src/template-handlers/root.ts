import type { RenderContext } from "@webkit/types";

import type { VirtualFileSystem } from "../core/virtual-fs.js";
import { renderAgents, renderReadme } from "../render/readme.js";
import { renderGitignore, renderRootPackageJson, renderTurboJson } from "../root.js";
import type { TemplateData } from "../types.js";
import { processTemplatesFromPrefix, writeText } from "./utils.js";

export const processRootTemplates = async (
  vfs: VirtualFileSystem,
  templates: TemplateData,
  config: RenderContext,
): Promise<void> => {
  processTemplatesFromPrefix(vfs, templates, "root", "", config);
  writeText(vfs, ".gitignore", renderGitignore());
  writeText(vfs, "README.md", renderReadme(config));
  writeText(vfs, "AGENTS.md", renderAgents(config));

  if (config.layout === "monorepo") {
    const rootPkg = renderRootPackageJson(config);
    if (rootPkg) writeText(vfs, "package.json", `${JSON.stringify(rootPkg, null, 2)}\n`);
    if (config.monorepoTool === "turborepo") {
      writeText(vfs, "turbo.json", renderTurboJson());
    }
  }
};
