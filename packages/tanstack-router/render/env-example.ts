import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => {
  const { ctx } = input;
  if (ctx.server === "none") return null;
  return `VITE_API_BASE="${ctx.apiUrl}"\n`;
};

export default renderer;
