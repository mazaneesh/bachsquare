import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import Layout from "./components/Layout.tsx";
import Home from "./pages/Home.tsx";
import meta from "./content/meta.json";

const Apply = lazy(() => import("./pages/Apply.tsx"));
const Scouts = lazy(() => import("./pages/Scouts.tsx"));
const Portfolio = lazy(() => import("./pages/Portfolio.tsx"));
const WritingIndex = lazy(() => import("./pages/WritingIndex.tsx"));
const WritingPost = lazy(() => import("./pages/WritingPost.tsx"));

type RouteEntry = { title: string; description: string };
const routes = meta.routes as Record<string, RouteEntry | undefined>;

function RouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const key = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
    // The Writing pages set their own title and description (src/lib/useDocumentMeta.ts).
    if (key === "/writing" || key.startsWith("/writing/")) return;
    const entry = routes[key] ?? routes["/"];
    if (!entry) return;
    document.title = entry.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", entry.description);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Layout>
      <RouteMeta />
      <Suspense fallback={<div aria-hidden="true" style={{ minHeight: "calc(100dvh - var(--nav-height))" }} />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/scouts" element={<Scouts />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/writing" element={<WritingIndex />} />
          <Route path="/writing/:slug" element={<WritingPost />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
