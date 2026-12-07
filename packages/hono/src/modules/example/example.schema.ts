import { index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "@/modules/auth/auth.schema.js";

// [EXAMPLE] Replace this table with your own domain entity.
// Convention: each module gets one file for its Drizzle table definitions.

export const posts = pgTable(
  "posts",
  {
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    published: text("published", { enum: ["draft", "published", "archived"] })
      .default("draft")
      .notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    userId: text("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [index("posts_user_id_index").on(t.userId)],
);
