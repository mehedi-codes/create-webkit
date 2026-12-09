import { VirtualFileSystem } from "./core/virtual-fs.js";
import { processBackendTemplates } from "./template-handlers/backend.js";
import { processFrontendTemplates } from "./template-handlers/frontend.js";
import { processRootTemplates } from "./template-handlers/root.js";
import { EMBEDDED_TEMPLATES } from "./templates.generated.js";
import type { GeneratorOptions, TemplateData, VirtualFileTree } from "./types.js";
import { GeneratorError } from "./types.js";

export const generate = async (options: GeneratorOptions): Promise<VirtualFileTree> => {
  const { config } = options;
  const templates: TemplateData = options.templates ?? (EMBEDDED_TEMPLATES as TemplateData);
  if (!templates || templates.size === 0) {
    throw new GeneratorError({
      message: "No templates provided. Templates must be passed or embedded.",
      phase: "initialization",
    });
  }

  const vfs = new VirtualFileSystem();
  try {
    await processRootTemplates(vfs, templates, config);
    await processFrontendTemplates(vfs, templates, config);
    await processBackendTemplates(vfs, templates, config);
  } catch (error) {
    if (error instanceof GeneratorError) throw error;
    throw new GeneratorError({
      message: error instanceof Error ? error.message : String(error),
      phase: "generation",
      cause: error,
    });
  }

  return {
    root: vfs.toTree(config.slug || config.projectName),
    fileCount: vfs.getFileCount(),
    directoryCount: vfs.getDirectoryCount(),
    config,
  };
};
