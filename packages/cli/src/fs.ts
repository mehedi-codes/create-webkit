import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { WebkitError } from "./errors.js";
import type { PlannedFile } from "./types.js";

export async function assertEmptyOrForce(target: string, force: boolean) {
  if (!existsSync(target)) return;
  const stats = await stat(target);
  if (!stats.isDirectory()) {
    if (!force) throw new WebkitError(`Target exists and is not a directory: ${target}. Use --force.`);
    return;
  }
  const entries = await readdir(target);
  if (entries.length === 0) return;
  if (!force) throw new WebkitError(`Target directory is not empty: ${target}. Use --force.`);
}

export async function writeProject(
  files: PlannedFile[],
  target: string,
  options: { force?: boolean } = {},
) {
  await assertEmptyOrForce(target, options.force ?? false);

  const temp = join(dirname(target), `.${basename(target)}.webkit-${randomUUID()}`);

  try {
    for (const file of files) {
      const destination = join(temp, file.path);
      await mkdir(dirname(destination), { recursive: true });
      if (file.content !== undefined) {
        await writeFile(destination, file.content, "utf8");
      } else if (file.source) {
        await copyFile(file.source, destination);
      }
    }

    if (existsSync(target)) await rm(target, { recursive: true, force: true });
    await rename(temp, target);
  } catch (error) {
    await rm(temp, { recursive: true, force: true });
    throw error;
  }
}
