import { useEffect } from "react";

/** Sets the document title and meta description for a page that is not listed in meta.json. */
export function useDocumentMeta(title: string, description: string): void {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
