export const docsPage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>API Reference</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; padding: 2rem; background: #fafafa; color: #171717; }
    main { max-width: 56rem; margin: 0 auto; }
    code { background: #eee; padding: .1rem .3rem; border-radius: .25rem; }
    .row { padding: .6rem 0; border-bottom: 1px solid #e5e5e5; }
    .method { display: inline-block; min-width: 4.5rem; font-weight: 700; }
  </style>
</head>
<body>
  <main>
    <h1>API Reference</h1>
    <p>Spec: <a href="/api/v1/openapi.json">/api/v1/openapi.json</a></p>
    <div id="paths">Loading local spec...</div>
  </main>
  <script>
    fetch("/api/v1/openapi.json")
      .then((response) => response.json())
      .then((spec) => {
        const root = document.getElementById("paths");
        root.textContent = "";
        for (const [path, methods] of Object.entries(spec.paths ?? {})) {
          for (const [method, operation] of Object.entries(methods)) {
            const row = document.createElement("div");
            row.className = "row";
            const verb = document.createElement("span");
            verb.className = "method";
            verb.textContent = method.toUpperCase();
            const name = document.createElement("code");
            name.textContent = path;
            row.append(verb, name);
            if (operation && operation.summary) {
              row.append(document.createTextNode(" — " + operation.summary));
            }
            root.appendChild(row);
          }
        }
      })
      .catch(() => {
        document.getElementById("paths").textContent = "Open /api/v1/openapi.json directly.";
      });
  </script>
</body>
</html>`;