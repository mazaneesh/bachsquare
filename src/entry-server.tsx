/*
 * Build time prerender. scripts/build-404.mjs loads the SSR build of this file and writes the
 * markup of each route into its index.html, so the page has content before any script runs.
 * src/main.tsx then hydrates it. The tree here must match the client tree in main.tsx.
 */
import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router";
import App from "./App.tsx";

/**
 * The markup for one URL, with the base path (for example /bachsquare/writing/). prerender waits
 * for every lazy route and Suspense boundary to resolve, so the output is the complete page.
 * An unlimited chunk size keeps each resolved boundary in place. Otherwise React moves a large one
 * into a hidden div with an inline script to swap it in, which leaves the page blank without scripts.
 */
export async function render(url: string): Promise<string> {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <StaticRouter basename={import.meta.env.BASE_URL} location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
    { progressiveChunkSize: Number.MAX_SAFE_INTEGER },
  );
  const chunks: Buffer[] = [];
  for await (const chunk of prelude) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer));
  return Buffer.concat(chunks).toString("utf8");
}
