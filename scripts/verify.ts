import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { scanProject } from "../apps/cli/src/guard.js";

type Check = { label: string; dir: string; args: string[] };
type Case = { id: string; flags: string[]; checks: Check[] };

const root = resolve(import.meta.dir, "..");
const cli = resolve(root, "apps", "cli", "src", "index.ts");
const bun = process.execPath;

const CMD_TIMEOUT_MS = 15 * 60 * 1000;

type Status = "pass" | "fail" | "skip";

const args = process.argv.slice(2);
const skipInstall = args.includes("--skip-install") || args.includes("--structure-only");
const listOnly = args.includes("--list");
const requestedCases = [
  ...args.filter((arg) => !arg.startsWith("--")),
  ...(process.env.WEBKIT_VERIFY_CASES ?? "").split(","),
]
  .map((value) => value.trim())
  .filter(Boolean);

const run = async (commandArgs: string[], cwd: string): Promise<Status> => {
  try {
    const child = Bun.spawn([bun, ...commandArgs], {
      cwd,
      stdio: ["inherit", "inherit", "inherit"],
      env: { ...process.env, CI: "1" },
    });

    const timer = setTimeout(() => {
      console.error(`\nTimed out after ${CMD_TIMEOUT_MS}ms: ${commandArgs.join(" ")}`);
      child.kill();
    }, CMD_TIMEOUT_MS);

    const code = await child.exited;
    clearTimeout(timer);
    return code === 0 ? "pass" : "fail";
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return "fail";
  }
};

const astro: Check[] = [
  { label: "astro check", dir: ".", args: ["run", "check"] },
  { label: "astro build", dir: ".", args: ["run", "build"] },
];
const tanstack: Check[] = [
  { label: "tanstack build", dir: ".", args: ["run", "build"] },
  { label: "tanstack typecheck", dir: ".", args: ["run", "typecheck"] },
];
const hono: Check[] = [
  { label: "hono type-check", dir: ".", args: ["run", "type-check"] },
  { label: "hono build", dir: ".", args: ["run", "build"] },
];

const inApp = (checks: Check[], dir: string): Check[] => checks.map((check) => ({ ...check, dir }));

const cases: Case[] = [
  {
    id: "site",
    flags: ["--preset", "site"],
    checks: astro,
  },
  {
    id: "app",
    flags: ["--preset", "app"],
    checks: tanstack,
  },
  {
    id: "api",
    flags: ["--preset", "api"],
    checks: hono,
  },
  {
    id: "api-bare-node",
    flags: [
      "--clients",
      "none",
      "--server",
      "hono",
      "--db",
      "none",
      "--auth",
      "none",
      "--runtime",
      "node",
    ],
    checks: hono,
  },
  {
    id: "astro-api-turbo",
    flags: [
      "--clients",
      "astro",
      "--server",
      "hono",
      "--db",
      "postgres",
      "--auth",
      "better-auth",
      "--monorepo-tool",
      "turborepo",
    ],
    checks: [...inApp(astro, "apps/public"), ...inApp(hono, "apps/api")],
  },
  {
    id: "tanstack-api-viteplus",
    flags: [
      "--clients",
      "tanstack-router",
      "--server",
      "hono",
      "--db",
      "postgres",
      "--auth",
      "better-auth",
      "--monorepo-tool",
      "vite-plus",
    ],
    checks: [...inApp(tanstack, "apps/private"), ...inApp(hono, "apps/api")],
  },
  {
    id: "hybrid-none",
    flags: ["--preset", "hybrid", "--monorepo-tool", "none"],
    checks: [
      ...inApp(astro, "apps/public"),
      ...inApp(tanstack, "apps/private"),
      ...inApp(hono, "apps/api"),
    ],
  },
  {
    id: "tanstack-api-bare",
    flags: [
      "--clients",
      "tanstack-router",
      "--server",
      "hono",
      "--db",
      "none",
      "--auth",
      "none",
      "--monorepo-tool",
      "none",
    ],
    checks: [...inApp(tanstack, "apps/private"), ...inApp(hono, "apps/api")],
  },
  {
    id: "api-db-only",
    flags: ["--clients", "none", "--server", "hono", "--db", "postgres", "--auth", "none"],
    checks: hono,
  },
  {
    id: "two-clients-no-server",
    flags: ["--clients", "astro,tanstack-router", "--server", "none", "--monorepo-tool", "none"],
    checks: [...inApp(astro, "apps/public"), ...inApp(tanstack, "apps/private")],
  },
];

if (listOnly) {
  for (const testCase of cases) {
    console.log(testCase.id);
  }
  process.exit(0);
}

const selectedCases =
  requestedCases.length === 0
    ? cases
    : cases.filter((testCase) => requestedCases.includes(testCase.id));

if (requestedCases.length > 0 && selectedCases.length !== requestedCases.length) {
  const known = new Set(cases.map((testCase) => testCase.id));
  const unknown = requestedCases.filter((name) => !known.has(name));
  console.error(`Unknown verify case(s): ${unknown.join(", ")}`);
  console.error(`Known cases: ${cases.map((testCase) => testCase.id).join(", ")}`);
  process.exit(1);
}

type Row = {
  id: string;
  create: Status;
  install: Status;
  build: Status;
  guard: Status;
  dir?: string;
};

const pad = (value: string, width: number) => value.padEnd(width);

const printTable = (rows: Row[]) => {
  const widths = {
    case: Math.max(4, ...rows.map((row) => row.id.length)),
    create: 6,
    install: 7,
    build: 5,
    guard: 5,
  };

  const header = [
    pad("case", widths.case),
    pad("create", widths.create),
    pad("install", widths.install),
    pad("build", widths.build),
    pad("guard", widths.guard),
  ].join("  ");

  console.log(`\n${header}`);
  console.log("-".repeat(header.length));

  for (const row of rows) {
    console.log(
      [
        pad(row.id, widths.case),
        pad(row.create, widths.create),
        pad(row.install, widths.install),
        pad(row.build, widths.build),
        pad(row.guard, widths.guard),
      ].join("  "),
    );
  }
};

const main = async () => {
  const rows: Row[] = [];

  for (const testCase of selectedCases) {
    console.log(`\n=== ${testCase.id} ===`);
    const parent = await mkdtemp(join(tmpdir(), `webkit-verify-${testCase.id}-`));
    const target = join(parent, testCase.id);

    const create = await run(
      [cli, "create", testCase.id, ...testCase.flags, "--yes", "--no-install"],
      parent,
    );

    let install: Status = "skip";
    let build: Status = "skip";
    let guard: Status = "skip";

    if (create === "pass") {
      if (skipInstall) {
        install = "skip";
        build = "skip";
      } else {
        install = await run(["install"], target);

        if (install === "pass") {
          const results: Status[] = [];
          for (const check of testCase.checks) {
            console.log(`\n-- ${check.label} --`);
            results.push(await run(check.args, join(target, check.dir)));
          }

          if (results.length > 0) {
            build = results.every((result) => result === "pass") ? "pass" : "fail";
          }
        }
      }

      if (!skipInstall ? install === "pass" : true) {
        const scanned = await scanProject(target);
        if (scanned.ok) {
          guard = "pass";
        } else {
          guard = "fail";
          for (const violation of scanned.violations) {
            console.error(`guard: ${violation}`);
          }
        }
      }
    }

    const failed = [create, install, build, guard].includes("fail");

    if (failed) {
      console.error(`\nFAILED ${testCase.id}: kept at ${target}`);
      rows.push({ id: testCase.id, create, install, build, guard, dir: target });
    } else {
      rows.push({ id: testCase.id, create, install, build, guard });
      await rm(parent, { recursive: true, force: true });
    }
  }

  printTable(rows);

  const failed = rows.filter((row) =>
    [row.create, row.install, row.build, row.guard].includes("fail"),
  );
  if (failed.length > 0) {
    console.error(`\n${failed.length} case(s) failed.`);
    for (const row of failed) {
      if (row.dir) console.error(`  ${row.id}: ${row.dir}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`\nAll ${rows.length} cases passed.`);
};

await main();
