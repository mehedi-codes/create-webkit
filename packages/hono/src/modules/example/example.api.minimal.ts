// [EXAMPLE] Feature-free version: no auth, no database.
import { createHono } from "@/utils/create-hono.js";

export const exampleRoutes = createHono().get("/", (c) =>
  c.json({ data: null, message: "Hello from the API", success: true }),
);