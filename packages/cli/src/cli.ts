import { defineCommand } from "citty";
import pc from "picocolors";
import { WebkitError, isWebkitError } from "./errors.js";
import { messages } from "./messages.js";
import {
  applyPreset,
  finalize,
  buildContext,
  Draft,
} from "./resolve.js";
import {
  promptMissing,
  askConfirm,
} from "./prompts.js";
import { createProject } from "./create.js";
import { installDependencies, initGit } from "./create.js";
import { realpathSync } from "node:fs";
import {
  dirname,
  resolve,
  sep,
} from "node:path";
import { fileURLToPath } from "node:url";
import type { ClientId, ServerId, RuntimeId, DbId, ApiId, AuthId, MonorepoTool } from "./types.js";
import { findOption, CLIENTS, SERVERS, RUNTIMES, LANGUAGES, APIS, DATABASES, AUTH, MONOREPO_TOOLS } from "./options.js";

const webkitRoot = resolve(realpathSync(dirname(fileURLToPath(import.meta.url))), "..", "..");

export const main = defineCommand({
  meta: { name: "create-webkit", description: "Local project generator for the create-webkit kits" },
  subCommands: {
    create: defineCommand({
      meta: { name: "create", description: "Create a project from the webkit kits" },
      args: {
        name: { type: "positional", required: false },
        preset: { type: "string" },
        clients: { type: "string" },
        server: { type: "string" },
        runtime: { type: "string" },
        lang: { type: "string" },
        api: { type: "string" },
        db: { type: "string" },
        auth: { type: "string" },
        "monorepo-tool": { type: "string" },
        "dry-run": { type: "boolean", default: false },
        force: { type: "boolean", default: false },
        yes: { type: "boolean", default: false },
        install: { type: "boolean", default: false },
        "no-install": { type: "boolean", default: false },
        git: { type: "boolean", default: false },
        "no-git": { type: "boolean", default: false },
      },
      async run({ args }) {
        try {
          const notices: string[] = [];
          const warnings: string[] = [];

          // 1. Apply preset first (if given)
          let draft: Draft = {};
          if (args.name !== undefined) draft.name = args.name;
          if (args.preset) {
            try {
              draft = applyPreset(draft, args.preset);
            } catch (error) {
              if (error instanceof WebkitError) {
                console.log(pc.red(error.message));
                process.exitCode = 1;
                return;
              }
              throw error;
            }
          }

          // 2. Override with explicit flags
          // clients comma-split, "none" → []
          if (args.clients !== undefined) {
            const parsed = args.clients
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            const valid: ClientId[] = [];
            for (const p of parsed) {
              if (p === "none") continue; // "none" means no clients
              const found = findOption(CLIENTS, p);
              if (!found) {
                console.log(pc.red(`Unknown client: ${p}`));
                process.exitCode = 1;
                return;
              }
              if (found?.status === "coming-soon") {
                console.log(messages.comingSoon(found.label));
                process.exitCode = 1;
                return;
              }
              valid.push(p as ClientId);
            }
            draft.clients = valid;
          }

          // server
          if (args.server !== undefined) {
            const server = args.server as ServerId;
            const found = findOption(SERVERS, server);
            if (!found) {
              console.log(pc.red(`Unknown server: ${server}`));
              process.exitCode = 1;
              return;
            }
            if (found?.status === "coming-soon") {
              console.log(messages.comingSoon(found.label));
              process.exitCode = 1;
              return;
            }
            draft.server = server;
          }

          // runtime
          if (args.runtime !== undefined) {
            const runtime = args.runtime as RuntimeId;
            const found = findOption(RUNTIMES, runtime);
            if (!found) {
              console.log(pc.red(`Unknown runtime: ${runtime}`));
              process.exitCode = 1;
              return;
            }
            if (found?.status === "coming-soon") {
              console.log(messages.comingSoon(found.label));
              process.exitCode = 1;
              return;
            }
            draft.runtime = runtime;
          }

          // lang
          if (args.lang !== undefined) {
            const lang = args.lang.toLowerCase();
            if (lang === "js" || lang === "javascript") {
              warnings.push("Wrong answer, using TypeScript instead");
              draft.language = "typescript";
            } else if (lang === "ts" || lang === "typescript") {
              draft.language = "typescript";
            } else {
              console.log(pc.red(`Unknown language: ${lang}`));
              process.exitCode = 1;
              return;
            }
          }

          // api
          if (args.api !== undefined) {
            const api = args.api as ApiId;
            const found = findOption(APIS, api);
            if (!found) {
              console.log(pc.red(`Unknown api: ${api}`));
              process.exitCode = 1;
              return;
            }
            if (found?.status === "coming-soon") {
              console.log(messages.comingSoon(found.label));
              process.exitCode = 1;
              return;
            }
            draft.api = api;
          }

          // db
          if (args.db !== undefined) {
            const db = args.db as DbId;
            const found = findOption(DATABASES, db);
            if (!found) {
              console.log(pc.red(`Unknown database: ${db}`));
              process.exitCode = 1;
              return;
            }
            if (found?.status === "coming-soon") {
              console.log(messages.comingSoon(found.label));
              process.exitCode = 1;
              return;
            }
            draft.db = db;
          }

          // auth
          if (args.auth !== undefined) {
            const auth = args.auth as AuthId;
            const found = findOption(AUTH, auth);
            if (!found) {
              console.log(pc.red(`Unknown auth: ${auth}`));
              process.exitCode = 1;
              return;
            }
            if (found?.status === "coming-soon") {
              console.log(messages.comingSoon(found.label));
              process.exitCode = 1;
              return;
            }
            draft.auth = auth;
          }

          // monorepo-tool
          if (args["monorepo-tool"] !== undefined) {
            const mtool = args["monorepo-tool"] as MonorepoTool;
            const found = findOption(MONOREPO_TOOLS, mtool);
            if (!found) {
              console.log(pc.red(`Unknown monorepo tool: ${mtool}`));
              process.exitCode = 1;
              return;
            }
            if (found?.status === "coming-soon") {
              console.log(messages.comingSoon(found.label));
              process.exitCode = 1;
              return;
            }
            draft.monorepoTool = mtool;
          }

          // 3. Non-interactive mode: if stdin is not a TTY, check for missing required flags
          const isTTY = typeof process.stdin !== "undefined" && process.stdin.isTTY;
          if (!isTTY) {
            if (draft.name === undefined) {
              throw new WebkitError("Missing required flag: --name");
            }
          }

          // 4. If TTY, prompt for missing values
          let promptNotices: string[] = [];
          if (isTTY) {
            const { draft: prompted, notices: pn } = await promptMissing(draft);
            draft = prompted;
            promptNotices = pn;
          }

          // 5. Finalize (applies rules 1-15, forces db/auth, etc.)
          const { selection, notices: finalNotices, warnings: finalWarnings } = finalize(
            draft as Draft,
          );
          notices.push(...finalNotices);
          warnings.push(...finalWarnings);

          // 6. Print warnings (red) and notices (yellow)
          for (const w of warnings) {
            console.log(pc.red(w));
          }
          for (const n of promptNotices) {
            console.error(pc.yellow(n));
          }
          for (const n of notices) {
            console.error(pc.yellow(n));
          }

          // 7. Build render context
          const ctx = buildContext(selection);

          // 8. Compute target directory
          const target = resolve(process.cwd(), selection.slug);

          // 9. Refuse to write inside the webkit checkout
          const isInsideWebkit =
            target === webkitRoot ||
            target.startsWith(webkitRoot + sep) ||
            webkitRoot.startsWith(target + sep);
          if (isInsideWebkit) {
            console.log(pc.red("Refusing to write inside the webkit checkout."));
            process.exitCode = 1;
            return;
          }
          // Refuse if target is a parent directory of cwd
          const cwdResolvedFromTarget = resolve(target, process.cwd());
          if (cwdResolvedFromTarget === "." || process.cwd().startsWith(target + sep)) {
            console.log(pc.red("Refusing to write into a parent directory of the current directory."));
            process.exitCode = 1;
            return;
          }

          // 10. Print summary
          const clientIds = selection.clients.length > 0 ? selection.clients.join(", ") : "none";
          const appDirs = ctx.apps.map((a) => a.dir).join(", ");
          const layoutLabel = selection.layout === "monorepo"
            ? `${selection.layout} (${selection.monorepoTool})`
            : selection.layout;

          console.log(`Project   ${selection.name}`);
          console.log(`Clients   ${clientIds}`);
          console.log(`Server    ${selection.server}`);
          console.log(`Runtime   ${selection.runtime}`);
          console.log(`Language  ${selection.language}`);
          console.log(`API       ${selection.api}`);
          console.log(
            `Database  ${selection.db === "postgres" ? "postgres (local)" : "none (local)"}`,
          );
          console.log(`Auth      ${selection.auth === "better-auth" ? "better-auth" : "none"}`);
          console.log(`Layout    ${layoutLabel}`);
          console.log(`Apps      ${appDirs}`);
          console.log(`Network   local only (install is the only registry call)`);

          // 11. Confirm unless --yes
          if (!args.yes && isTTY) {
            const confirmed = await askConfirm();
            if (!confirmed) {
              console.log(pc.red("Cancelled."));
              process.exitCode = 1;
              return;
            }
          }

          // 12. Create project
          const dryRun = args["dry-run"];
          const force = args.force;

          if (dryRun) {
            const { files, target: t } = await createProject({
              packagesDir: webkitRoot,
              target,
              ctx,
              dryRun: true,
              force,
            });
            const relFiles = files.map((f) => f.slice(t.length + 1));
            console.log(`Dry run: would create ${relFiles.length} file(s) at ${target}`);
            console.log("Dry run complete. No files were written.");
            process.exitCode = 0;
            return;
          }

          const { files } = await createProject({
            packagesDir: webkitRoot,
            target,
            ctx,
            dryRun: false,
            force,
          });

          // 13. Optional install and git init
          if (args.install && !args["no-install"]) {
            await installDependencies(target);
          }
          if (args.git && !args["no-git"]) {
            await initGit(target);
          }

          // 14. Print success
          console.log(`Created ${target} (${files.length} files)`);

          process.exitCode = 0;
        } catch (error) {
          if (isWebkitError(error)) {
            console.log(pc.red(error.message));
            process.exitCode = 1;
            return;
          }
          throw error;
        }
      },
    }),
  },
});

export { webkitRoot };