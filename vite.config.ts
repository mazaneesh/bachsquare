import { existsSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin, type HtmlTagDescriptor } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { site } from "./site.config.ts";
import { heroFiles, heroSizes, heroSrcSet } from "./src/lib/hero.ts";
import { posts, writingIndex } from "./src/content/writing.ts";
import { artPath, artSrcSet, coverSizes, featureSizes, pageTitle, pickWidth, postPath } from "./src/lib/writing.ts";

const owner = site.github.replace(/^https?:\/\/github\.com\//, "").split("/")[0] ?? "";
const siteUrl = site.customDomain
  ? `https://${site.customDomain}/`
  : `https://${owner}.github.io${site.basePath}`;

const meta = JSON.parse(readFileSync(new URL("./src/content/meta.json", import.meta.url), "utf8")) as {
  siteName: string;
  routes: Record<string, { title: string; description: string }>;
};
const home = meta.routes["/"] ?? { title: site.name, description: "" };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function siteHead(): Plugin {
  let base = "/";
  return {
    name: "bsv-site-head",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const tags: HtmlTagDescriptor[] = [];
        const head = (tag: string, attrs: Record<string, string | boolean>) =>
          tags.push({ tag, attrs, injectTo: "head" });
        const metaTag = (attrs: Record<string, string>) => head("meta", attrs);

        metaTag({ name: "description", content: home.description });
        head("link", { rel: "canonical", href: siteUrl });
        metaTag({ property: "og:type", content: "website" });
        metaTag({ property: "og:site_name", content: meta.siteName });
        metaTag({ property: "og:title", content: home.title });
        metaTag({ property: "og:description", content: home.description });
        metaTag({ property: "og:image", content: `${siteUrl}og.jpg` });
        metaTag({ property: "og:url", content: siteUrl });
        metaTag({ name: "twitter:card", content: "summary_large_image" });
        metaTag({ name: "theme-color", content: "#F4EFE6" });
        head("link", { rel: "manifest", href: `${base}site.webmanifest` });
        head("link", { rel: "icon", href: `${base}icons/favicon.svg`, type: "image/svg+xml" });
        head("link", { rel: "icon", href: `${base}icons/favicon.ico`, sizes: "48x48" });
        head("link", { rel: "apple-touch-icon", href: `${base}icons/apple-touch-icon.png` });

        if (ctx.bundle) {
          const names = Object.keys(ctx.bundle);
          // Every face the first screen uses, so none of them is discovered late: the hero footnote is
          // italic and the hero note sets the Greek letters in Inter. The serif Greek is tiny and laid out at load.
          for (const pattern of [
            /source-serif-4-latin-normal[^/]*\.woff2$/,
            /inter-latin-normal[^/]*\.woff2$/,
            /source-serif-4-latin-italic[^/]*\.woff2$/,
            /inter-greek-normal[^/]*\.woff2$/,
            /source-serif-4-greek-normal[^/]*\.woff2$/,
          ]) {
            const file = names.find((n) => pattern.test(n));
            if (file) {
              head("link", {
                rel: "preload",
                as: "font",
                type: "font/woff2",
                href: `${base}${file}`,
                crossorigin: "",
              });
            }
          }
        }

        head("link", {
          rel: "preload",
          as: "image",
          type: "image/avif",
          imagesrcset: heroSrcSet(base, "avif"),
          imagesizes: heroSizes,
          fetchpriority: "high",
        });

        return { html: html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(home.title)}</title>`), tags };
      },
    },
    buildStart() {
      const referenced = [
        "icons/favicon.svg",
        "icons/favicon.ico",
        "icons/apple-touch-icon.png",
        "site.webmanifest",
        "og.jpg",
        ...heroFiles,
      ];
      const missing = referenced.filter((f) => !existsSync(new URL(`./public/${f}`, import.meta.url)));
      if (missing.length > 0) {
        const bar = "!".repeat(64);
        console.warn(`\n${bar}\nWARNING: public files referenced by the build are missing:\n  ${missing.join("\n  ")}\n${bar}\n`);
      }
    },
    generateBundle() {
      if (site.customDomain) {
        this.emitFile({ type: "asset", fileName: "CNAME", source: `${site.customDomain}\n` });
      }
    },
  };
}

/**
 * Writing. Serves virtual:writing-summaries (every post without its body, so the home teaser and the
 * Writing index stay small) and writes .vite/writing-routes.json, the route meta that
 * scripts/build-404.mjs prerenders for /writing and each post. Paths in it are relative to the base.
 */
function writing(): Plugin {
  const id = "virtual:writing-summaries";
  const resolved = `\0${id}`;
  return {
    name: "bsv-writing",
    resolveId(source) {
      return source === id ? resolved : null;
    },
    load(source) {
      if (source !== resolved) return null;
      const summaries = posts.map(({ body: _body, ...rest }) => rest);
      return `export const writingIndex = ${JSON.stringify(writingIndex)};\nexport const summaries = ${JSON.stringify(summaries)};\n`;
    },
    generateBundle() {
      const essay = posts.find((p) => p.kind === "essay");
      const routes: Record<string, object> = {
        "/writing": {
          title: pageTitle(writingIndex.heading),
          description: writingIndex.intro,
          page: "src/pages/WritingIndex.tsx",
          // The essay card's cover is the largest element on first paint.
          ...(essay ? { preload: { srcset: artSrcSet("", essay.cover, "3x2", "avif"), sizes: featureSizes } } : {}),
        },
      };
      for (const post of posts) {
        routes[postPath(post.slug)] = {
          title: pageTitle(post.title),
          description: post.dek,
          page: "src/pages/WritingPost.tsx",
          type: "article",
          published: post.date,
          image: artPath(post.cover, "3x2", pickWidth(post.cover, "3x2", 1200), "jpg"),
          preload: { srcset: artSrcSet("", post.cover, "3x2", "avif"), sizes: coverSizes },
        };
      }
      this.emitFile({ type: "asset", fileName: ".vite/writing-routes.json", source: JSON.stringify(routes, null, 2) });
    },
  };
}

/*
 * Two builds. The client build writes dist/. The SSR build (vite build --ssr src/entry-server.tsx)
 * writes the prerender bundle that scripts/build-404.mjs runs in Node to fill each route's HTML.
 * It needs no public files, manifest or CSS, and react, react-dom and react-router stay external.
 */
export default defineConfig(({ isSsrBuild }) => ({
  base: site.basePath,
  plugins: [react(), tailwindcss(), siteHead(), writing()],
  build: isSsrBuild
    ? { target: "node20", assetsInlineLimit: 0, copyPublicDir: false, emptyOutDir: true, cssCodeSplit: false }
    : { target: "es2022", assetsInlineLimit: 0, manifest: true },
}));
