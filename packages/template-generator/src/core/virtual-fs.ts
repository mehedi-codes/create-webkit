import type { Dirent } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";

import { memfs } from "memfs";

import type { VirtualDirectory, VirtualFile } from "../types.js";

export class VirtualFileSystem {
  private _fs: ReturnType<typeof memfs>["fs"];
  private _sourcePathMap: Map<string, string> = new Map();

  constructor() {
    const { fs } = memfs();
    this._fs = fs;
  }

  writeFile(filePath: string, content: string, sourcePath?: string): void {
    const path = this.normalizePath(filePath);
    const dir = dirname(path);
    if (dir && dir !== "/" && dir !== ".") {
      this._fs.mkdirSync(dir, { recursive: true });
    }
    this._fs.writeFileSync(path, content, { encoding: "utf-8" });
    if (sourcePath) this._sourcePathMap.set(path, sourcePath);
  }

  readFile(filePath: string): string | undefined {
    try {
      return this._fs.readFileSync(this.normalizePath(filePath), "utf-8") as string;
    } catch {
      return undefined;
    }
  }

  exists(path: string): boolean {
    try {
      this._fs.statSync(this.normalizePath(path));
      return true;
    } catch {
      return false;
    }
  }

  getAllFiles(): string[] {
    const files: string[] = [];
    this.walkDir("/", files, true);
    return files;
  }

  getFileCount(): number {
    return this.getAllFiles().length;
  }

  getDirectoryCount(): number {
    const dirs: string[] = [];
    this.walkDir("/", dirs, false);
    return dirs.length;
  }

  toTree(rootName = "project"): VirtualDirectory {
    const root: VirtualDirectory = { type: "directory", path: "", name: rootName, children: [] };
    this.buildTree("/", root);
    this.sortChildren(root);
    return root;
  }

  clear(): void {
    const { fs } = memfs();
    this._fs = fs;
    this._sourcePathMap.clear();
  }

  private walkDir(dir: string, results: string[], filesOnly: boolean): void {
    try {
      for (const entry of this._fs.readdirSync(dir, { withFileTypes: true }) as Dirent[]) {
        const fullPath = join(dir, entry.name).replaceAll("\\", "/");
        const relativePath = fullPath.replace(/^\//, "");
        if (entry.isDirectory()) {
          if (!filesOnly) results.push(relativePath);
          this.walkDir(fullPath, results, filesOnly);
        } else if (entry.isFile() && filesOnly) {
          results.push(relativePath);
        }
      }
    } catch {}
  }

  private buildTree(dir: string, parent: VirtualDirectory): void {
    try {
      for (const entry of this._fs.readdirSync(dir, { withFileTypes: true }) as Dirent[]) {
        const fullPath = join(dir, entry.name).replaceAll("\\", "/");
        const relativePath = fullPath.replace(/^\//, "");
        if (entry.isDirectory()) {
          const dirNode: VirtualDirectory = {
            type: "directory",
            path: relativePath,
            name: entry.name,
            children: [],
          };
          parent.children.push(dirNode);
          this.buildTree(fullPath, dirNode);
        } else if (entry.isFile()) {
          const content = this._fs.readFileSync(fullPath, "utf-8") as string;
          const sourcePath = this._sourcePathMap.get(fullPath);
          const fileNode: VirtualFile = {
            type: "file",
            path: relativePath,
            name: entry.name,
            content,
            extension: extname(entry.name).slice(1),
          };
          if (sourcePath) fileNode.sourcePath = sourcePath;
          parent.children.push(fileNode);
        }
      }
    } catch {}
  }

  private sortChildren(node: VirtualDirectory): void {
    node.children.sort((a, b) => {
      if (a.type === "directory" && b.type === "file") return -1;
      if (a.type === "file" && b.type === "directory") return 1;
      return a.name.localeCompare(b.name);
    });
    for (const child of node.children) {
      if (child.type === "directory") this.sortChildren(child);
    }
  }

  private normalizePath(p: string): string {
    return "/" + normalize(p).replace(/^\/+/, "").replaceAll("\\", "/");
  }
}
