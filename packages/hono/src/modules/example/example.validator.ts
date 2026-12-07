import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-zod";
import { z } from "zod";
import { posts } from "./example.schema.js";

// [EXAMPLE] Replace with your own domain validators.
// Convention: Zod schemas are separated from Drizzle tables so they can evolve independently.

export const insertPostSchema = createInsertSchema(posts, {
  content: z.string().min(1),
  published: z.enum(["draft", "published", "archived"]).default("draft"),
  title: z.string().min(1).max(255),
}).omit({ createdAt: true, id: true, updatedAt: true, userId: true });

export const selectPostSchema = createSelectSchema(posts);

export const updatePostSchema = createUpdateSchema(posts).omit({
  createdAt: true,
  id: true,
  updatedAt: true,
  userId: true,
});

export type SelectPost = z.infer<typeof selectPostSchema>;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type UpdatePost = z.infer<typeof updatePostSchema>;
