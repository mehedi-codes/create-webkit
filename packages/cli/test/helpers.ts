import { buildContext, finalize, type Draft } from "../src/resolve.js";
import { renderHelpers } from "../src/render/package-json.js";
import type { PackageJson, RenderContext, RenderInput } from "../src/types.js";

export const makeContext = (draft: Draft): RenderContext =>
  buildContext(finalize({ name: "my-app", ...draft }).selection);

export const makeInput = (
  draft: Draft,
  pkg: PackageJson = {},
  id?: RenderContext["apps"][number]["id"],
): RenderInput => {
  const ctx = makeContext(draft);
  const app = ctx.apps.find((candidate) => candidate.id === id) ?? ctx.apps[0];
  if (!app) throw new Error("The draft produced no apps.");
  return { ctx, app, pkg, helpers: renderHelpers };
};
