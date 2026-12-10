import type { Field } from "../../content/types.ts";
import { ui } from "../../content/site.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
const NAME_SPLIT = /[,&;/\n]|\band\b/i;

export function isUrl(value: string): boolean {
  if (/\s/.test(value)) return false;
  const withScheme = SCHEME.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname;
    return host.includes(".") && !host.startsWith(".") && !host.endsWith(".");
  } catch {
    return false;
  }
}

export function teamNameCount(value: string): number {
  return value
    .trim()
    .split(NAME_SPLIT)
    .filter((part) => part.trim() !== "").length;
}

/** Returns an error message, or null when the value is acceptable. */
export function validateField(field: Field, value: string): string | null {
  if (field.correct !== undefined) return null;
  const text = value.trim();
  if (text === "") return field.required ? ui.errors.required : null;
  if (field.type === "email" && !EMAIL.test(text)) return ui.errors.email;
  if (field.type === "url" && !isUrl(text)) return ui.errors.url;
  if (field.type === "number") {
    if (!/^\d+$/.test(text)) return ui.errors.number;
    if (field.min !== undefined && Number(text) < field.min) return ui.errors.number;
  }
  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return ui.errors.tooLong.replace("{max}", String(field.maxLength));
  }
  if (field.rule === "teamNames" && teamNameCount(text) < 2) return ui.errors.teamNames;
  return null;
}
