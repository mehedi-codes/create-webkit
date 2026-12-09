import type { RenderContext } from "@webkit/types";

export type TemplateData = Map<string, string>;

export type VirtualFile = {
  type: "file";
  path: string;
  name: string;
  content: string;
  extension: string;
  sourcePath?: string;
};

export type VirtualDirectory = {
  type: "directory";
  path: string;
  name: string;
  children: VirtualNode[];
};

export type VirtualNode = VirtualFile | VirtualDirectory;

export type VirtualFileTree = {
  root: VirtualDirectory;
  fileCount: number;
  directoryCount: number;
  config: RenderContext;
};

export type GeneratorOptions = {
  config: RenderContext;
  templates?: TemplateData;
};

export class GeneratorError extends Error {
  phase?: string;
  cause?: unknown;

  constructor(opts: { message: string; phase?: string; cause?: unknown }) {
    super(opts.message);
    this.name = "GeneratorError";
    this.phase = opts.phase;
    this.cause = opts.cause;
  }
}
