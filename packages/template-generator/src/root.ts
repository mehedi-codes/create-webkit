import type { PackageJson, RenderContext } from "@webkit/types";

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

const turborepoDependencies = { turbo: "^2.5.0", "cross-env": "^10.0.0" } as const;
const vitePlusDependencies = { "vite-plus": "^1.9.0" } as const;

const devDependencies = (ctx: RenderContext) => {
  switch (ctx.monorepoTool) {
    case "turborepo":
      return { ...turborepoDependencies } satisfies Record<string, string>;
    case "vite-plus":
      return { ...vitePlusDependencies } satisfies Record<string, string>;
    default:
      return {} satisfies Record<string, string>;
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
