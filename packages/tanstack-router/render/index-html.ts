import type { Renderer } from "../../cli/src/types.js";

const renderer: Renderer = (input) => {
  const title = input.helpers.escapeHtml(input.ctx.projectName);

  return `<!doctype html>
<html lang="en">

<head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
</head>

<body>
    <div id="root"></div>
    <script type="module" src="/src/app.tsx"></script>
</body>

</html>
`;
};

export default renderer;
