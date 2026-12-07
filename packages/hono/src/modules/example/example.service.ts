import { and, count, eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { posts } from "./example.schema.js";
import type { InsertPost, SelectPost, UpdatePost } from "./example.validator.js";

// [EXAMPLE] Replace with your own business logic.
// Convention: services receive `db` and `userId` explicitly — no hidden imports.

export const postServices = (db: NodePgDatabase, userId: string) => ({
  create: async (post: InsertPost) => {
    const [created] = await db
      .insert(posts)
      .values({ ...post, userId })
      .returning();
    return created;
  },

  deleteById: async (postId: string) => {
    const [deleted] = await db
      .delete(posts)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .returning();
    return deleted;
  },
  list: async () => {
    const [data, meta] = await Promise.all([
      db.select().from(posts).where(eq(posts.userId, userId)),
      db
        .select({ published: posts.published, total: count() })
        .from(posts)
        .where(eq(posts.userId, userId))
        .groupBy(posts.published),
    ]);
    return { posts: data, meta };
  },

  updateById: async (postId: string, post: UpdatePost) => {
    const [updated] = await db
      .update(posts)
      .set(post)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .returning();
    return updated;
  },
});
