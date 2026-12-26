import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { certSchema } from "./lib/cert-schema";
import { projectSchema } from "./lib/project-schema";

// Files starting with "_" are skipped, so they can be used for drafts.
const projects = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/projects" }),
  schema: projectSchema,
});

const certs = defineCollection({
  loader: glob({ pattern: "**/[^_]*.md", base: "./src/content/certs" }),
  schema: certSchema,
});

export const collections = { projects, certs };
