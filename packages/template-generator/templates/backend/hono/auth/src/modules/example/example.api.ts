// [EXAMPLE] Replace this file with your own route definitions.
// Convention: routes use @hono/zod-openapi for auto-generated OpenAPI specs.

import { $, createRoute, z } from "@hono/zod-openapi";

import { verifyAuth } from "@/middlewares/verify-auth.js";
import { createHono } from "@/utils/create-hono.js";
import { apiResponse } from "@/utils/openapi-responses.js";
import { postServices } from "./example.service.js";
import { insertPostSchema, selectPostSchema, updatePostSchema } from "./example.validator.js";

const paramSchema = z.object({ id: z.uuid() });

const listRoute = createRoute({
  method: "get",
  path: "/",
  tags: ["Example"],
  responses: {
    200: {
      content: { "application/json": { schema: apiResponse(z.any()) } },
      description: "Posts retrieved",
    },
  },
});

const createPostRoute = createRoute({
  method: "post",
  path: "/",
  tags: ["Example"],
  request: {
    body: { content: { "application/json": { schema: insertPostSchema } } },
  },
  responses: {
    201: {
      content: { "application/json": { schema: apiResponse(selectPostSchema) } },
      description: "Post created",
    },
  },
});

const updateRoute = createRoute({
  method: "patch",
  path: "/{id}",
  tags: ["Example"],
  request: {
    body: { content: { "application/json": { schema: updatePostSchema } } },
    params: paramSchema,
  },
  responses: {
    200: {
      content: { "application/json": { schema: apiResponse(selectPostSchema) } },
      description: "Post updated",
    },
    404: {
      content: { "application/json": { schema: apiResponse(z.null()) } },
      description: "Post not found",
    },
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/{id}",
  request: { params: paramSchema },
  tags: ["Example"],
  responses: {
    200: {
      content: { "application/json": { schema: apiResponse(selectPostSchema) } },
      description: "Post deleted",
    },
    404: {
      content: { "application/json": { schema: apiResponse(z.null()) } },
      description: "Post not found",
    },
  },
});

export const exampleRoutes = $(createHono().use("*", verifyAuth()))
  .openapi(listRoute, async (c) => {
    const data = await postServices(c.var.db, c.var.user.id).list();
    return c.json({ message: "Posts retrieved", success: true, data }, 200);
  })
  .openapi(createPostRoute, async (c) => {
    const body = c.req.valid("json");
    const post = await postServices(c.var.db, c.var.user.id).create(body);
    return c.json({ data: post, message: "Post created", success: true }, 201);
  })
  .openapi(updateRoute, async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const post = await postServices(c.var.db, c.var.user.id).updateById(id, body);
    if (!post) return c.json({ data: null, message: "Post not found", success: false }, 404);
    return c.json({ data: post, message: "Post updated", success: true }, 200);
  })
  .openapi(deleteRoute, async (c) => {
    const { id } = c.req.valid("param");
    const post = await postServices(c.var.db, c.var.user.id).deleteById(id);
    if (!post) return c.json({ data: null, message: "Post not found", success: false }, 404);
    return c.json({ data: post, message: "Post deleted", success: true }, 200);
  });
