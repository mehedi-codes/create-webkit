import * as fs from "node:fs/promises";
import { dirname, join } from "node:path";

import { getBinaryTemplatesRoot } from "./core/template-reader.js";
import type { VirtualDirectory, VirtualFile, VirtualFileTree, VirtualNode } from "./types.js";

const BINARY_FILE_MARKER = "[Binary file]";

const isMissingPathError = (cause: unknown): boolean =>
  cause instanceof Error && "code" in cause && (cause as { code?: string }).code === "ENOENT";

export class FileWriteError extends Error {
  path?: string;
  cause?: unknown;

  constructor(opts: { message: string; path?: string; cause?: unknown }) {
    super(opts.message);
    this.name = "FileWriteError";
    this.path = opts.path;
    this.cause = opts.cause;
  }
}

export const writeTree = async (tree: VirtualFileTree, destDir: string): Promise<void> => {
  for (const child of tree.root.children) {
    await writeNodeInternal(child, destDir, "");
  }
};

const writeNodeInternal = async (
  node: VirtualNode,
  baseDir: string,
  relativePath: string,
): Promise<void> => {
  const fullPath = join(baseDir, relativePath, node.name);
  const nodePath = relativePath ? join(relativePath, node.name) : node.name;

  if (node.type === "file") {
    const fileNode = node as VirtualFile;
    await assertSafeWritePath(baseDir, fullPath);
    await fs.mkdir(dirname(fullPath), { recursive: true });
    if (fileNode.content === BINARY_FILE_MARKER && fileNode.sourcePath) {
      await copyBinaryFile(fileNode.sourcePath, fullPath);
    } else if (fileNode.content !== BINARY_FILE_MARKER) {
      await fs.writeFile(fullPath, fileNode.content, "utf-8");
    }
  } else {
    await assertSafeWritePath(baseDir, fullPath);
    await fs.mkdir(fullPath, { recursive: true });
    for (const child of (node as VirtualDirectory).children) {
      await writeNodeInternal(child, baseDir, nodePath);
    }
  }
};

const copyBinaryFile = async (templatePath: string, destPath: string): Promise<void> => {
  const templatesRoot = getBinaryTemplatesRoot();
  const sourcePath = join(templatesRoot, templatePath);
  await fs.copyFile(sourcePath, destPath);
};

const assertSafeWritePath = async (baseDir: string, destinationPath: string): Promise<void> => {
  const pathMod = await import("node:path");
  const resolvedBase = pathMod.resolve(baseDir);
  const resolvedDestination = pathMod.resolve(destinationPath);
  const relativeDestination = pathMod.relative(resolvedBase, resolvedDestination);

  if (
    relativeDestination === ".." ||
    relativeDestination.startsWith(".." + pathMod.sep) ||
    pathMod.isAbsolute(relativeDestination)
  ) {
    throw new FileWriteError({
      message: "Refusing to write outside project directory: " + resolvedDestination,
      path: resolvedDestination,
    });
  }

  let currentPath = resolvedBase;
  const segments = relativeDestination.split(pathMod.sep).filter(Boolean);
  for (const segment of ["", ...segments]) {
    if (segment) currentPath = join(currentPath, segment);
    let stats;
    try {
      stats = await fs.lstat(currentPath);
    } catch (error) {
      if (isMissingPathError(error)) return;
      throw error;
    }
    if (stats.isSymbolicLink()) {
      throw new FileWriteError({
        message: "Refusing to write through symbolic link: " + currentPath,
        path: currentPath,
      });
    }
  }
};
