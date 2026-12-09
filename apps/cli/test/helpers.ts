import type { RenderContext } from "@webkit/types";

import { buildContext, finalize, type Draft } from "../src/resolve.js";

export const makeContext = (draft: Draft): RenderContext =>
  buildContext(finalize({ name: "my-app", ...draft }).selection);
