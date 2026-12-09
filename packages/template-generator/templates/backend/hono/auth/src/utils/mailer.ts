import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

type Email = {
  from?: string;
  to: string;
  subject: string;
  html: string;
  text: string;
};

const safe = (value: string) => value.replace(/[^a-z0-9@.-]+/gi, "_");

export const deliverEmail = async ({ from, to, subject, html, text }: Email) => {
  const dir = join(process.cwd(), ".emails");
  await mkdir(dir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = join(dir, `${stamp}-${safe(to)}.html`);
  await writeFile(file, html, "utf8");

  console.log(`\n[email] from: ${from ?? "local"}`);
  console.log(`[email] ${subject} -> ${to}`);
  console.log(`[email] saved: ${file}`);
  console.log(`[email] ${text}\n`);
};