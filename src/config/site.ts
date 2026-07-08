/**
 * Central site configuration. Edit this one file to change branding,
 * navigation and social links across the whole site.
 */
export const SITE = {
  name: "Open Source Bharat",
  shortName: "OSB",
  domain: "opensourcebharat.org",
  url: "https://opensourcebharat.org",
  tagline: "Free & open source software, built in Bharat, for everyone.",
  description:
    "Open Source Bharat is a community-driven organization building free, open source products and tools across modern technologies and AI — free for all, forever.",
  // Used for OG/Twitter cards. Tip: export a 1200x630 PNG for best support
  // across social platforms (some don't render SVG cards) and point here.
  ogImage: "/images/og-default.svg",
  email: "hello@opensourcebharat.org",
} as const;

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products/" },
  { label: "Docs", href: "/docs/" },
  { label: "About", href: "/about/" },
] as const;

export const SOCIAL = {
  github: "https://github.com/opensourcebharat",
  twitter: "https://twitter.com/opensourcebharat",
  discord: "",
  linkedin: "",
} as const;
