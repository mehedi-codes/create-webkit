import { resolve } from "node:path";
import { WebkitError } from "./errors.js";
import { planProject } from "./compose.js";
import { writeProject } from "./fs.js";
import type { RenderContext } from "./types.js";

export type CreateOptions = {
  packagesDir: string;
  target: string;          // absolute path
  ctx: RenderContext;
  dryRun?: boolean;
  force?: boolean;
};

export async function createProject(
  options: CreateOptions,
): Promise<{ files: string[]; target: string }> {
  const planned = await planProject(options.packagesDir, options.ctx);
  const files = planned.map((file) => resolve(options.target, file.path)).sort();

  if (!options.dryRun) {
    await writeProject(planned, options.target, { force: options.force });
  }

  return { files, target: options.target };
}

export async function installDependencies(target: string) {
  const proc = Bun.spawn(["bun", "install"], { cwd: target, stdout: "inherit", stderr: "inherit" });
  const code = await proc.exited;
  if (code !== 0) throw new WebkitError("bun install failed.");
}

export async function initGit(target: string) {
  const proc = Bun.spawn(["git", "init", "--initial-branch=main"], { cwd: target, stdout: "inherit", stderr: "inherit" });
  await proc.exited;
}