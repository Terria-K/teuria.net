import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      image: image(),
      date: z.date()
    })
});

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.date(),
      tags: z.array(z.string().refine((x) => x === x.toLowerCase(), "Tag must be lowercase.")).optional(),
      image: image(),
      draft: z.boolean().optional()
    })
});

const artworks = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/artworks" }),
  schema: z.object({
    name: z.string().optional(),
    description: z.string().optional()
  })
});

const fourOFour = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/404" })
});

export const collections = {
  projects,
  posts,
  artworks,
  ["404"]: fourOFour
};
