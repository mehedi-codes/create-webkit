import { hash } from "@node-rs/argon2";
import { db } from "@/config/db.js";
import { accounts, sessions, users } from "@/modules/auth/auth.schema.js";

const argonOptions = {
  algorithm: 2 as const,
  memoryCost: 65536,
  outputLen: 32,
  parallelism: 4,
  timeCost: 3,
};

const SEED_USERS = [
  {
    email: "alice@example.com",
    firstName: "Alice",
    lastName: "Johnson",
    name: "Alice Johnson",
  },
  {
    email: "bob@example.com",
    firstName: "Bob",
    lastName: "Smith",
    name: "Bob Smith",
  },
] as const;

(async () => {
  const startTime = Date.now();

  await db.delete(accounts);
  await db.delete(sessions);
  await db.delete(users);

  const passwordHash = await hash("password123", argonOptions);

  for (const u of SEED_USERS) {
    const userId = crypto.randomUUID();

    await db.insert(users).values({
      email: u.email,
      emailVerified: true,
      firstName: u.firstName,
      id: userId,
      lastName: u.lastName,
      name: u.name,
    });

    await db.insert(accounts).values({
      accountId: u.email,
      id: crypto.randomUUID(),
      password: passwordHash,
      providerId: "credential",
      userId,
    });
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`Seed completed in ${elapsed}s`);
  console.log("  alice@example.com / password123");
  console.log("  bob@example.com   / password123");
})().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
