import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { resolve, dirname, basename, join } from "node:path";

import { generate, writeTree } from "@webkit/template-generator";
import type { VirtualDirectory, VirtualNode } from "@webkit/template-generator";
import type { RenderContext } from "@webkit/types";

import { WebkitError } from "./errors.js";

export type CreateOptions = {
  target: string;
  ctx: RenderContext;
  dryRun?: boolean;
  force?: boolean;
};

const flattenPaths = (node: VirtualNode, prefix = ""): string[] => {
  if (node.type === "file") return [prefix ? prefix + "/" + node.name : node.name];
  const dir = node as VirtualDirectory;
  if (node.path === "") return dir.children.flatMap((child) => flattenPaths(child, ""));
  const base = prefix ? prefix + "/" + node.name : node.name;
  return dir.children.flatMap((child) => flattenPaths(child, base));
};

const assertEmptyOrForce = async (target: string, force: boolean) => {
  if (!existsSync(target)) return;
  const s = await stat(target);
  if (!s.isDirectory()) {
    if (!force)
      throw new WebkitError("Target exists and is not a directory: " + target + ". Use --force.");
    return;
  }
  const entries = await readdir(target);
  if (entries.length === 0) return;
  if (!force) throw new WebkitError("Target directory is not empty: " + target + ". Use --force.");
};

export async function createProject(
  options: CreateOptions,
): Promise<{ files: string[]; target: string }> {
  const tree = await generate({ config: options.ctx });
  const files = flattenPaths(tree.root)
    .map((file) => resolve(options.target, file))
    .sort();

  if (!options.dryRun) {
    await assertEmptyOrForce(options.target, options.force ?? false);

    const temp = join(
      dirname(options.target),
      "." + basename(options.target) + ".webkit-" + randomUUID(),
    );

    try {
      await mkdir(temp, { recursive: true });
      await writeTree(tree, temp);
      if (existsSync(options.target)) {
        await rm(options.target, { recursive: true, force: true });
      }
      await rename(temp, options.target);
    } catch (error) {
      await rm(temp, { recursive: true, force: true });
      throw error;
    }
  }

  return { files, target: options.target };
}

export async function installDependencies(target: string) {
  const proc = Bun.spawn(["bun", "install"], { cwd: target, stdout: "inherit", stderr: "inherit" });
  const code = await proc.exited;
  if (code !== 0) throw new WebkitError("bun install failed.");
}

export async function initGit(target: string) {
  const proc = Bun.spawn(["git", "init", "--initial-branch=main"], {
    cwd: target,
    stdout: "inherit",
    stderr: "inherit",
  });
  await proc.exited;
}
