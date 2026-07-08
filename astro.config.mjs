// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// The production site URL. Used for sitemap, canonical URLs and OG tags.
// Override at build time with:  SITE_URL=https://example.org npm run build
const site = process.env.SITE_URL ?? "https://opensourcebharat.org";

// https://astro.build/config
export default defineConfig({
  site,
  // Static output — every page is pre-rendered to HTML and uploaded to S3.
  // To add server-rendered/dynamic routes later, install an adapter
  // (e.g. @astrojs/aws-lambda via SST/OpenNext) and set `output: "server"`
  // or mark individual routes with `export const prerender = false`.
  output: "static",
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    // Emit /about/index.html style files — friendlier for S3 + CloudFront.
    format: "directory",
  },
});
