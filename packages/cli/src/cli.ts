import { defineCommand } from "citty";
import pc from "picocolors";
import { isWebkitError } from "./errors.js";

export const main = defineCommand({
  meta: { name: "webkit", description: "Local project generator for the webkit kits" },
  subCommands: {
    create: defineCommand({
      meta: { name: "create", description: "Create a project from the kits" },
      args: {
        name: { type: "positional", required: false },
        preset: { type: "string" },
      },
      run({ args }) {
        try {
          console.log("create stub", args);
        } catch (error) {
          if (isWebkitError(error)) {
            console.error(pc.red(error.message));
            process.exitCode = error.code === "abort" ? 1 : 1;
            return;
          }
          throw error;
        }
      },
    }),
  },
});
