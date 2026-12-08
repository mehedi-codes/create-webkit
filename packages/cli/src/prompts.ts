import { confirm, isCancel, multiselect, select, text } from "@clack/prompts";
import pc from "picocolors";
import { WebkitError } from "./errors.js";
import { assertSlug, slugify } from "./slug.js";
import { messages } from "./messages.js";
import {
  CLIENTS,
  SERVERS,
  RUNTIMES,
  LANGUAGES,
  APIS,
  DATABASES,
  AUTH,
  MONOREPO_TOOLS,
  findOption,
} from "./options.js";
import type {
  AuthId,
  ClientId,
  DbId,
  RuntimeId,
  ServerId,
  MonorepoTool,
  Layout,
  ApiId,
} from "./types.js";
import type { Draft } from "./resolve.js";

export async function askName(): Promise<string> {
  const value = await text({
    message: "Project name",
    placeholder: "my-app",
    validate: (value: string | undefined) => {
      if (!value) return "Project name is required";
      try {
        const slug = slugify(value);
        assertSlug(slug);
      } catch (error) {
        return (error as Error).message;
      }
      return undefined;
    },
  });
  if (isCancel(value)) throw new WebkitError("Cancelled.", "abort");
  return value as string;
}

export async function askClients(): Promise<ClientId[]> {
  for (;;) {
    const values = [
      ...CLIENTS.map((option) => ({ label: option.label, value: option.value })),
      { label: "None (backend only)", value: "__none__" },
    ];
    const result = await multiselect({ message: "Clients", options: values });
    if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
    const selected = result as (ClientId | "__none__")[];
    if (selected.includes("__none__") && selected.length > 1) {
      console.log(messages.pickSomething());
      continue;
    }
    if (selected.includes("__none__")) return [];
    const found = selected.find(
      (v) => v !== "__none__" && findOption(CLIENTS, v)?.status === "coming-soon",
    );
    if (found) {
      console.log(messages.comingSoon(findOption(CLIENTS, found)!.label));
      continue;
    }
    return selected as ClientId[];
  }
}

export async function askServer(clients: ClientId[]): Promise<ServerId> {
  const options = clients.length === 0
    ? SERVERS.filter((option) => option.value !== "none")
    : SERVERS;
  for (;;) {
    const result = await select({
      message: "Server",
      options: options.map((option) => ({ label: option.label, value: option.value })),
    });
    if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
    const server = result as ServerId;
    const found = findOption(SERVERS, server);
    if (found?.status === "coming-soon") {
      console.log(messages.comingSoon(found.label));
      continue;
    }
    return server;
  }
}

export async function askRuntime(): Promise<RuntimeId> {
  const result = await select({
    message: "Runtime",
    options: RUNTIMES.map((option) => ({ label: option.label, value: option.value })),
  });
  if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
  const found = findOption(RUNTIMES, result);
  if (found?.status === "coming-soon") {
    console.log(messages.comingSoon(found.label));
    throw new WebkitError(`${found.label} is coming soon.`, "coming-soon");
  }
  return result as RuntimeId;
}

export async function askLanguage(): Promise<"typescript" | "javascript"> {
  const result = await select({
    message: "Language",
    options: LANGUAGES.map((option) => ({ label: option.label, value: option.value })),
  });
  if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
  const found = findOption(LANGUAGES, result);
  if (found?.status === "coming-soon") {
    console.log(messages.comingSoon(found.label));
    throw new WebkitError(`${found.label} is coming soon.`, "coming-soon");
  }
  if (result === "javascript") {
    console.error(messages.wrongLanguage());
    return "typescript";
  }
  return result as "typescript" | "javascript";
}

export async function askApi(): Promise<ApiId> {
  const result = await select({
    message: "API",
    options: APIS.map((option) => ({ label: option.label, value: option.value })),
  });
  if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
  const found = findOption(APIS, result);
  if (found?.status === "coming-soon") {
    console.log(messages.comingSoon(found.label));
    throw new WebkitError(`${found.label} is coming soon.`, "coming-soon");
  }
  return result as ApiId;
}

export async function askDb(): Promise<DbId> {
  const result = await select({
    message: "Database",
    options: DATABASES.map((option) => ({ label: option.label, value: option.value })),
  });
  if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
  const found = findOption(DATABASES, result);
  if (found?.status === "coming-soon") {
    console.log(messages.comingSoon(found.label));
    throw new WebkitError(`${found.label} is coming soon.`, "coming-soon");
  }
  return result as DbId;
}

export async function askAuth(db: DbId): Promise<AuthId> {
  const result = await select({
    message: "Authentication",
    options: AUTH.map((option) => ({ label: option.label, value: option.value })),
  });
  if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
  const found = findOption(AUTH, result);
  if (found?.status === "coming-soon") {
    console.log(messages.comingSoon(found.label));
    throw new WebkitError(`${found.label} is coming soon.`, "coming-soon");
  }
  return result as AuthId;
}

export async function askMonorepoTool(layout: Layout): Promise<MonorepoTool> {
  const result = await select({
    message: "Monorepo Tool",
    options: MONOREPO_TOOLS.map((option) => ({ label: option.label, value: option.value })),
  });
  if (isCancel(result)) throw new WebkitError("Cancelled.", "abort");
  const found = findOption(MONOREPO_TOOLS, result);
  if (found?.status === "coming-soon") {
    console.log(messages.comingSoon(found.label));
    throw new WebkitError(`${found.label} is coming soon.`, "coming-soon");
  }
  return result as MonorepoTool;
}

export async function askConfirm(): Promise<boolean> {
  const value = await confirm({ message: "Create the project in the current directory?", initialValue: true });
  if (isCancel(value)) throw new WebkitError("Cancelled.", "abort");
  return value;
}

export async function promptMissing(draft: Draft): Promise<{ draft: Draft; notices: string[] }> {
  let d = { ...draft };
  const notices: string[] = [];

  if (!d.name) {
    d.name = await askName();
  }
  if (!d.clients || d.clients.length === 0) {
    d.clients = await askClients();
  }
  if (!d.server) {
    d.server = await askServer(d.clients ?? []);
  }
  if (!d.runtime) {
    d.runtime = await askRuntime();
  }
  if (!d.language) {
    d.language = await askLanguage();
  }
  if (d.server === "hono") {
    if (!d.api) d.api = await askApi();
    if (!d.db) d.db = await askDb();
    if (!d.auth) d.auth = await askAuth(d.db);
  } else {
    if (!d.api) d.api = "rest";
    if (!d.db) d.db = "none";
    if (!d.auth) d.auth = "none";
  }

  const appCount = (d.clients ?? []).length + (d.server === "hono" ? 1 : 0);
  if (appCount >= 2) {
    d.monorepoTool = d.monorepoTool ?? await askMonorepoTool("monorepo");
  } else {
    d.monorepoTool = "none";
  }

  // Rule 4: auth implies db
  if (d.auth === "better-auth" && d.db === "none") {
    d.db = "postgres";
    notices.push("Better Auth requires a database; PostgreSQL selected.");
  }

  return { draft: d, notices };
}