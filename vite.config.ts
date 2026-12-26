import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { siteConfig } from "./src/data/site-config";
import { structuredData } from "./src/data/structured-data";
export default defineConfig({
  server: { proxy: { "/api": "http://127.0.0.1:4180" } },
  plugins: [
    react(),
    {
      name: "academy-metadata",
      transformIndexHtml() {
        return [
          {
            tag: "title",
            children: siteConfig.social.title,
            injectTo: "head" as const,
          },
          {
            tag: "link",
            attrs: { rel: "canonical", href: siteConfig.url },
            injectTo: "head" as const,
          },
          ...Object.entries({
            description: siteConfig.social.description,
            "og:title": siteConfig.social.title,
            "og:description": siteConfig.social.description,
            "og:type": "website",
            "og:url": siteConfig.url,
            "og:site_name": siteConfig.name,
            "twitter:card": "summary",
            "twitter:title": siteConfig.social.title,
            "twitter:description": siteConfig.social.description,
          }).map(([key, content]) => ({
            tag: "meta",
            attrs: {
              [key.startsWith("og:") ? "property" : "name"]: key,
              content,
            },
            injectTo: "head" as const,
          })),
          {
            tag: "script",
            attrs: { type: "application/ld+json" },
            children: JSON.stringify(structuredData),
            injectTo: "head" as const,
          },
        ];
      },
    },
  ],
});
