export type OptionStatus = "enabled" | "coming-soon";

export type Option = {
  value: string;
  label: string;
  status: OptionStatus;
  hint?: string;
};

export const CLIENTS: Option[] = [
  { value: "astro", label: "Astro (public site)", status: "enabled" },
  { value: "tanstack-router", label: "TanStack Router (private dashboard)", status: "enabled" },
  { value: "next", label: "Next.js", status: "coming-soon" },
  { value: "react-native", label: "React Native (Expo)", status: "coming-soon" },
  { value: "tanstack-start", label: "TanStack Start", status: "coming-soon" },
];

export const SERVERS: Option[] = [
  { value: "hono", label: "Hono", status: "enabled" },
  { value: "none", label: "None", status: "enabled" },
  { value: "express", label: "Express", status: "coming-soon" },
  { value: "fastify", label: "Fastify", status: "coming-soon" },
];

export const RUNTIMES: Option[] = [
  { value: "bun", label: "Bun", status: "enabled" },
  { value: "node", label: "Node.js", status: "enabled" },
];

export const LANGUAGES: Option[] = [
  { value: "typescript", label: "TypeScript", status: "enabled" },
  { value: "javascript", label: "JavaScript", status: "enabled" },
];

export const APIS: Option[] = [
  { value: "rest", label: "REST (Hono + zod-openapi)", status: "enabled" },
  { value: "orpc", label: "oRPC", status: "coming-soon" },
  { value: "trpc", label: "tRPC", status: "coming-soon" },
];

export const DATABASES: Option[] = [
  { value: "none", label: "None", status: "enabled" },
  { value: "postgres", label: "PostgreSQL (local)", status: "enabled" },
  { value: "mysql", label: "MySQL", status: "coming-soon" },
  { value: "mongodb", label: "MongoDB", status: "coming-soon" },
  { value: "sqlite", label: "SQLite / libSQL", status: "coming-soon" },
];

export const AUTH: Option[] = [
  { value: "none", label: "None", status: "enabled" },
  { value: "better-auth", label: "Better Auth", status: "enabled" },
];

export const MONOREPO_TOOLS: Option[] = [
  { value: "none", label: "None (bun --filter)", status: "enabled" },
  { value: "turborepo", label: "Turborepo", status: "enabled" },
  { value: "vite-plus", label: "Vite+", status: "enabled" },
];

export const findOption = (options: Option[], value: string) =>
  options.find((option) => option.value === value);
