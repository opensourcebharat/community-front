# Open Source Bharat — Website

The official website for **[opensourcebharat.org](https://opensourcebharat.org)** — a
community-driven organization building free, open source products and tools across
modern technologies and AI.

Built to be **fast, responsive and subtle**, and to deploy as a static site on
**AWS S3 + CloudFront + Route53** with one-command [AWS CDK](https://aws.amazon.com/cdk/)
infrastructure.

---

## Tech stack

| Concern        | Choice                                            | Why                                                            |
| -------------- | ------------------------------------------------- | -------------------------------------------------------------- |
| Framework      | [Astro 5](https://astro.build)                    | Ships ~zero JS by default → lightning fast. Easy to add dynamic/SSR later. |
| Styling        | [Tailwind CSS v4](https://tailwindcss.com)        | Utility-first, tiny purged CSS, built-in dark mode.            |
| Content        | Astro Content Collections (Markdown)              | Add products & docs by dropping in a Markdown file.            |
| Hosting        | S3 (private) + CloudFront (OAC) + Route53         | Cheap, global, HTTPS, fast.                                    |
| Infrastructure | AWS CDK (TypeScript)                              | Reproducible, version-controlled, `cdk deploy`.                |

The production build is **~200 KB total** with near-zero JavaScript (only a tiny
inline theme toggle, mobile menu and screenshot lightbox).

---

## Project structure

```
.
├── astro.config.mjs          # Astro + Tailwind + sitemap config
├── src/
│   ├── config/site.ts        # ← Edit site name, nav, social links here
│   ├── content.config.ts     # Schemas for products & docs collections
│   ├── content/
│   │   ├── products/          # One .md per product (e.g. lekhini.md)
│   │   └── docs/              # One .md per documentation page
│   ├── components/            # Header, Footer, ProductCard, DownloadButtons, …
│   ├── layouts/BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro            # Home
│   │   ├── about.astro            # About us
│   │   ├── products/
│   │   │   ├── index.astro        # Product list
│   │   │   └── [slug].astro       # ← Common product page (shared by all products)
│   │   └── docs/
│   │       ├── index.astro
│   │       └── [slug].astro       # Common docs page
│   └── styles/global.css      # Design tokens (colors/fonts) + dark mode
├── public/                    # Static assets served as-is
│   ├── favicon.svg
│   └── images/products/       # ← Drop product logos & screenshots here
└── infra/                     # AWS CDK deployment (see "Deploying to AWS")
```

---

## Local development

Requires **Node.js 20+**.

```bash
npm install        # install dependencies
npm run dev        # start dev server at http://localhost:4321
npm run build      # production build to ./dist
npm run preview    # preview the production build locally
```

---

## Adding a product

Every product shares the same page template (`src/pages/products/[slug].astro`),
so adding one is just a Markdown file.

1. Create `src/content/products/<your-product>.md`:

   ```markdown
   ---
   name: My Tool
   tagline: A short, punchy one-liner.
   summary: A 1–2 sentence description shown on cards.
   icon: /images/products/my-tool-logo.svg
   version: 1.0.0
   license: MIT
   status: stable            # stable | beta | coming-soon
   featured: true            # show on the home page
   order: 2                  # sort order (lower = first)
   tags: [Desktop, AI]
   github: https://github.com/opensourcebharat/my-tool
   docsSlug: my-tool-guide   # links to /docs/my-tool-guide/
   downloads:
     - { platform: windows, url: "https://.../My-Tool-Setup.exe", label: "Windows 10/11", arch: x64 }
     - { platform: mac,     url: "https://.../My-Tool.dmg",        label: "macOS 12+",   arch: Universal }
     - { platform: linux,   url: "https://.../My-Tool.AppImage",   label: "AppImage",    arch: x86_64 }
   screenshots:
     - { src: /images/products/my-tool-1.png, alt: "Main window" }
   ---

   Long-form description in **Markdown**. This becomes the product page body.
   ```

2. Add the product's images to `public/images/products/`.
3. (Optional) Add docs — see below. Done. The product appears on `/products/`
   automatically, with download buttons for each platform, a GitHub link and a
   docs link.

### Adding documentation

Create `src/content/docs/<slug>.md`:

```markdown
---
title: Getting started with My Tool
description: A short summary for the docs index.
product: my-tool      # the product's filename/slug — links them together
order: 1
---

# Getting started

Your Markdown documentation here…
```

It shows up at `/docs/<slug>/` with a sidebar grouping docs by product.

### Images

- Place assets in `public/images/…` and reference them by path (`/images/...`).
- SVG and PNG both work. The seeded Lekhini assets are SVG placeholders — replace
  them with real screenshots/logos.
- For best social sharing, export a **1200×630 PNG** and point `SITE.ogImage`
  in `src/config/site.ts` at it.

### Branding & customization

- **Site name, nav, social links:** `src/config/site.ts`
- **Colors & fonts:** the `@theme` block in `src/styles/global.css`
  (`--color-brand-*` = saffron, `--color-leaf-*` = green).

---

## Deploying to AWS

Infrastructure lives in [`infra/`](./infra) as an AWS CDK app. It provisions:

- A **private S3 bucket** (no public access) served only through CloudFront via
  Origin Access Control (OAC).
- A **CloudFront** distribution: HTTPS, HTTP/2 + HTTP/3, compression, security
  headers, India/Asia edge locations, and a URL-rewrite function so clean URLs
  like `/about/` resolve to `/about/index.html`.
- An **ACM certificate** (in `us-east-1`, required by CloudFront), DNS-validated.
- A **Route53 hosted zone** plus `A`/`AAAA` alias records for the apex and `www`.
- Automatic **upload of `./dist`** and a **cache invalidation** on every deploy.

The stack is split in two because the certificate can only be validated **after**
your domain's nameservers point at Route53.

### Prerequisites

1. An AWS account and the AWS CLI configured with credentials
   (`aws configure` or `aws sso login`).
2. Node.js 20+.
3. Your domain registered (anywhere). You'll repoint its nameservers in step 3.

```bash
cd infra
npm install
```

### Step 1 — Bootstrap CDK (once per account/region)

CDK needs a one-time bootstrap in `us-east-1` (where this app deploys):

```bash
npx cdk bootstrap aws://<ACCOUNT_ID>/us-east-1
```

### Step 2 — Create the hosted zone

```bash
npm run deploy:dns          # deploys OsbDnsStack
# To use a different domain:
#   npx cdk deploy OsbDnsStack -c domain=yourdomain.org
```

When it finishes, CDK prints a **`NameServers`** output — four values like
`ns-123.awsdns-45.com, …`.

### Step 3 — Delegate your domain to Route53

At your domain registrar (GoDaddy, Namecheap, Google Domains, etc.), set the
domain's **nameservers** to the four values from step 2. DNS delegation usually
propagates within minutes (can take up to ~48 h). Verify with:

```bash
dig +short NS opensourcebharat.org
```

You should see the AWS nameservers.

### Step 4 — Build the site

From the **repo root**:

```bash
npm run build               # produces ./dist
```

### Step 5 — Deploy the site

```bash
cd infra
npm run deploy:site         # deploys OsbSiteStack
#   npx cdk deploy OsbSiteStack -c domain=yourdomain.org
```

This creates + validates the certificate, the CloudFront distribution and DNS
records, uploads `./dist`, and invalidates the cache. Certificate validation
typically takes a few minutes. When done, your site is live at
**https://opensourcebharat.org** (and `www.`).

> The certificate validation in step 5 only succeeds once the nameservers from
> step 3 have propagated — that's why the DNS stack is deployed and delegated
> first.

### Updating the site later

After any content/code change:

```bash
npm run build               # repo root
cd infra && npm run deploy:site
```

CDK re-uploads `./dist` and invalidates the CloudFront cache so changes go live.

### Tearing down

```bash
cd infra
npx cdk destroy OsbSiteStack    # removes bucket, CloudFront, cert, records
# The hosted zone is retained by default (so you don't lose NS delegation).
# To remove it too:
npx cdk destroy OsbDnsStack
```

### Useful CDK commands

| Command                    | Description                          |
| -------------------------- | ------------------------------------ |
| `npm run diff`             | Show pending infra changes           |
| `npm run synth`            | Synthesize CloudFormation templates  |
| `npm run deploy:dns`       | Deploy the hosted-zone stack         |
| `npm run deploy:site`      | Deploy the website stack             |

---

## Going dynamic later

The site is static today but designed to grow:

- **Client-side API calls** — fetch from any backend API directly in a
  `<script>` or an interactive island. Works on static hosting, no changes
  needed.
- **Server rendering / API routes** — install an AWS adapter
  ([SST](https://sst.dev) / [OpenNext](https://opennext.js.org) for Astro on
  Lambda), set `output: "server"` in `astro.config.mjs`, and mark individual
  routes with `export const prerender = false`. Pull live project details,
  documentation, releases, etc. from a CMS or API at request time.
- **Interactive components** — add a UI framework island
  (`npx astro add react` / `vue` / `svelte`) only where you need interactivity;
  the rest of the site stays zero-JS.

---

## License

Content and code released under open source licenses. See individual
repositories for details.

Made with ♥ in Bharat.
