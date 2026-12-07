import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) =>
  `export const APP_NAME = ${JSON.stringify(input.ctx.projectName)};\n`;

export default renderer;
