import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "./styles/index.css";
import App from "./App.tsx";

const container = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Every route page is prerendered at build time (src/entry-server.tsx) and names its URL in
// data-path, so it is hydrated. 404.html and the dev server have an empty root, and a server that
// answers an unknown path with another route's page must not hydrate it, so both render afresh.
const trim = (path: string) => path.replace(/\/+$/, "");
const prerendered = container.dataset.path;
if (container.firstElementChild && prerendered !== undefined && trim(prerendered) === trim(location.pathname)) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
