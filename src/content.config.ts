import { defineCollection } from "astro:content";
import { z } from "astro/zod";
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
      type: z.enum(["case-study", "essay"]).default("case-study"),
    }),
});

const labs = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/labs" }),
  schema: () =>
    z.object({
      name: z.string(),
      description: z.string(),
      status: z.enum(["planned", "building", "shipped"]).default("planned"),
      category: z.enum(["extension", "devtool", "pwa", "jev"]),
      technologies: z.array(z.string()).default([]),
      tags: z.array(z.string()).default([]),
      image: z.string().optional(),
      sourceCode: z.string().optional(),
      preview: z.string().optional(),
      score: z.number().default(0),
      date: z.coerce.date().optional(),
      metrics: z
        .array(
          z.object({
            label: z.string(),
            value: z.string(),
          })
        )
        .default([]),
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

export const collections = { blog, projects, labs, certifications, techs, tools };
