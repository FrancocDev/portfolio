import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const blog = defineCollection({
  loader: glob({
    pattern: ["[0-9][0-9]-*.md", "[0-9][0-9]-*.mdx"],
    base: "./src/data/blog",
  }),
  schema: () =>
    z.object({
      pubDatetime: z.coerce.date(),
      author: z.string().optional(),
      image: z.string().optional(),
      title: z.string(),
      draft: z.boolean().default(false),
      modDatetime: z.coerce.date().optional(),
      tags: z.array(z.string()).default(["engineering"]),
      category: z.string().default("engineering"),
      description: z.string(),
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/projects" }),
  schema: () =>
    z.object({
      name: z.string(),
      technologies: z.array(z.string()),
      tags: z.array(z.string()).default([]),
      description: z.string(),
      image: z.string().optional(),
      sourceCode: z.string().optional(),
      preview: z.string().optional(),
      type: z.union([
        z.literal("core"),
        z.literal("side"),
        z.literal("hobby"),
        z.literal("library"),
      ]),
      score: z.number().default(0),
      date: z.coerce.date().optional(),
    }),
});

const certifications = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/certifications" }),
  schema: () =>
    z.object({
      title: z.string(),
      issuer: z.string(),
      issueDate: z.coerce.date(),
      sourceUrl: z.string().optional(),
      score: z.number(),
      display: z.boolean().default(true),
      tags: z.array(z.string()).default([]),
      description: z.string().optional(),
    }),
});

const techs = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/techs" }),
  schema: () =>
    z.object({
      title: z.string(),
      category: z.string(),
      featured: z.boolean().default(false),
    }),
});

const tools = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/tools" }),
  schema: () =>
    z.object({
      title: z.string(),
      url: z.string(),
      category: z.string(),
      subcategory: z.string(),
      description: z.string(),
      featured: z.boolean().default(false),
    }),
});

export const collections = { blog, projects, certifications, techs, tools };
