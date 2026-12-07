import type { PackageJson, RenderContext } from "./types.js";

const devScript = (ctx: RenderContext) => {
  switch (ctx.monorepoTool) {
    case "turborepo":
      return "cross-env TURBO_TELEMETRY_DISABLED=1 turbo run dev";
    case "vite-plus":
      return "vp run -r dev";
    default:
      return "bun run --filter '*' dev";
  }
};

const buildScript = (ctx: RenderContext) => {
  switch (ctx.monorepoTool) {
    case "turborepo":
      return "cross-env TURBO_TELEMETRY_DISABLED=1 turbo run build";
    case "vite-plus":
      return "vp run -r build";
    default:
      return "bun run --filter '*' build";
  }
};

const devDependencies = (ctx: RenderContext): Record<string, string> => {
  switch (ctx.monorepoTool) {
    case "turborepo":
      return { turbo: "^2.5.0", "cross-env": "^10.0.0" };
    case "vite-plus":
      return { "vite-plus": "^1.9.0" };
    default:
      return {};
  }
};

export function renderRootPackageJson(ctx: RenderContext): PackageJson | null {
  if (ctx.layout === "single") return null;

  const pkg: PackageJson = {
    name: ctx.slug,
    private: true,
    type: "module",
    workspaces: ["apps/*"],
    scripts: {
      dev: devScript(ctx),
      build: buildScript(ctx),
    },
  };

  const deps = devDependencies(ctx);
  if (Object.keys(deps).length > 0) pkg.devDependencies = deps;

  return pkg;
}

export function renderGitignore(): string {
  return `node_modules/
dist/
.astro/
.output/
generated/
*.tsbuildinfo
.env
.env.*
!.env.example
.emails/
.DS_Store
`;
}

export function renderTurboJson(): string {
  return `${JSON.stringify(
    {
      tasks: {
        build: {
          dependsOn: ["^build"],
          outputs: ["dist/**", "build/**", ".astro/**", ".output/**"],
        },
        dev: { cache: false, persistent: true },
      },
    },
    null,
    2,
  )}\n`;
}
