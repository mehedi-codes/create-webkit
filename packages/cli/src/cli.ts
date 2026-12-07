import { defineCommand } from "citty";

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
        console.log("create stub", args);
      },
    }),
  },
});