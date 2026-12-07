import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => input.helpers.stableJson(input.helpers.basePackageJson(input));

export default renderer;
