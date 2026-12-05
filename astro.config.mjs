import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";
import expressiveCode from "astro-expressive-code";
import icon from "astro-icon";
import rehypeExternalLinks from "rehype-external-links";
import { loadEnv } from "vite";
// import remarkUnwrapImages from "remark-unwrap-images";

import { expressiveCodeOptions } from "./src/site.config";
import { remarkReadingTime } from "./src/utils/remarkReadingTime.ts";

// Astro doesn't expose .env vars to the config file itself, so load them
// explicitly via Vite (replaces the dotenv dependency).
const { SITE_URL } = loadEnv(
  process.env.NODE_ENV || "production",
  process.cwd(),
  "",
);

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  prefetch: true,

  // Content-Security-Policy, kept in code so it doesn't depend on the host
  // (GitHub Pages can't set headers; Cloudflare could, but this survives a
  // move). Astro emits it as a <meta> on every page and hashes each inline and
  // bundled script and style, so script-src needs no 'unsafe-inline'. This is
  // why the site uses native view transitions, not <ClientRouter />, which
  // Astro's CSP doesn't support. Test with build + preview: dev has no CSP.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https:",
        "font-src 'self' data:",
        "connect-src 'self' https://cloudflareinsights.com",
        "frame-src https://giscus.app",
        "media-src 'self'",
        "manifest-src 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ],
      scriptDirective: {
        // Giscus comments and the Cloudflare Web Analytics beacon (the proxy injects it).
        resources: [
          "'self'",
          "https://giscus.app",
          "https://static.cloudflareinsights.com",
        ],
      },
      styleDirective: {
        resources: [
          "'self'",
          "https://giscus.app",
          // style="" attributes only (style-src-attr): code highlighting and
          // view-transition-name set them per element. <style> elements are hashed.
          { kind: "attribute", resource: "'unsafe-inline'" },
        ],
      },
    },
  },

  // Inline all CSS to eliminate render-blocking stylesheets
  build: {
    inlineStylesheets: "always",
  },

  // Responsive images by default: every <Image>/<Picture> emits a srcset +
  // sizes unless it opts into a fixed layout. Small fixed-size assets
  // (avatar, logos) set layout="fixed" at the call site.
  image: {
    layout: "constrained",
  },

  //   output: "server",

  integrations: [expressiveCode(expressiveCodeOptions), icon(), mdx()],

  vite: {
    plugins: [tailwindcss()],
  },

  fonts: [
    {
      provider: fontProviders.fontshare(),
      name: "Satoshi",
      cssVariable: "--font-sans",
      styles: ["normal", "italic"],
    },
  ],

  markdown: {
    processor: unified({
      remarkPlugins: [remarkReadingTime],
      rehypePlugins: [
        [
          rehypeExternalLinks,
          {
            target: "_blank",
            rel: ["nofollow, noopener, noreferrer"],
          },
        ],
      ],
      remarkRehype: {
        footnoteLabelProperties: {
          className: [""],
        },
      },
    }),
  },
});
