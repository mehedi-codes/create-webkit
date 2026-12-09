import type { RenderContext } from "@webkit/types";

import {
  isBinaryFile,
  processTemplateString,
  transformFilename,
} from "../core/template-processor.js";
import type { VirtualFileSystem } from "../core/virtual-fs.js";
import type { TemplateData } from "../types.js";

export const processTemplatesFromPrefix = (
  vfs: VirtualFileSystem,
  templates: TemplateData,
  prefix: string,
  destPrefix: string,
  config: RenderContext,
): void => {
  const normalized = prefix.endsWith("/") ? prefix : prefix + "/";
  for (const [templatePath, content] of templates) {
    if (!templatePath.startsWith(normalized)) continue;
    const relativePath = templatePath.slice(normalized.length);
    const outputPath = transformFilename(relativePath);
    const destPath = destPrefix ? destPrefix + "/" + outputPath : outputPath;
    let processed: string;
    if (isBinaryFile(templatePath)) {
      processed = "[Binary file]";
    } else if (templatePath.endsWith(".hbs")) {
      processed = processTemplateString(content, config);
    } else {
      processed = content;
    }
    const sourcePath = isBinaryFile(templatePath) ? templatePath : undefined;
    vfs.writeFile(destPath, processed, sourcePath);
  }
};

export const writeText = (vfs: VirtualFileSystem, path: string, content: string): void => {
  vfs.writeFile(path, content.endsWith("\n") ? content : content + "\n");
};
