import { resolve } from "node:path";
import { planProject } from "./compose.js";
import { writeProject } from "./fs.js";
import type { RenderContext } from "./types.js";

export type CreateOptions = {
  packagesDir: string;
  target: string;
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
