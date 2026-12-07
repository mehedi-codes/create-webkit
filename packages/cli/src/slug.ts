import { WebkitError } from "./errors.js";

const INVALID = /^[a-z0-9][a-z0-9-_]*$/;
const PATHY = /[\\/]|\.\./;

export const slugify = (input: string) => {
  const trimmed = input.trim();
  if (PATHY.test(trimmed)) {
    throw new WebkitError("Project name must not contain a path");
  }
  return trimmed
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

export const assertSlug = (slug: string) => {
  if (!INVALID.test(slug)) {
    throw new WebkitError("Project name must match ^[a-z0-9][a-z0-9-_]*$");
  }
  return slug;
};
