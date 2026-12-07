import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => {
  const { ctx } = input;
  if (ctx.server === "none") return null;
  return `PUBLIC_API_URL="${ctx.apiUrl}"\n`;
};

export default renderer;
