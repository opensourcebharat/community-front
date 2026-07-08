import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/**
 * Products collection.
 * Add a new product by dropping a Markdown file in src/content/products/.
 * The frontmatter below drives the product card + the common product page;
 * the Markdown body is rendered as the long-form tool description.
 */
const products = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/products" }),
  schema: z.object({
    name: z.string(),
    tagline: z.string(),
    summary: z.string(),
    // Path to a logo/icon in /public (e.g. "/images/products/lekhini-logo.svg")
    icon: z.string(),
    // Optional larger hero image shown on the product page header.
    cover: z.string().optional(),
    version: z.string().default("1.0.0"),
    license: z.string().default("MIT"),
    status: z.enum(["stable", "beta", "coming-soon"]).default("stable"),
    featured: z.boolean().default(false),
    order: z.number().default(100),
    tags: z.array(z.string()).default([]),
    github: z.string().url().optional(),
    website: z.string().url().optional(),
    // Slug of the docs entry for this product (links to /docs/<docsSlug>/).
    docsSlug: z.string().optional(),
    // Cross-platform download links. Any subset of platforms is allowed.
    downloads: z
      .array(
        z.object({
          platform: z.enum(["windows", "mac", "linux"]),
          url: z.string().url(),
          label: z.string().optional(),
          arch: z.string().optional(),
        }),
      )
      .default([]),
    screenshots: z
      .array(
        z.object({
          src: z.string(),
          alt: z.string(),
        }),
      )
      .default([]),
  }),
});

/**
 * Docs collection. One Markdown file per documentation page.
 * Link a doc to a product via the `product` field (the product's slug/id).
 */
const docs = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/docs" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    // Product slug this doc belongs to (e.g. "lekhini"). Optional for general docs.
    product: z.string().optional(),
    order: z.number().default(100),
  }),
});

export const collections = { products, docs };
