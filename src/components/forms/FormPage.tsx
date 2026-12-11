import { useId, useRef, useState, type FormEvent } from "react";
import { NavLink } from "react-router";
import { nav } from "../../content/site.ts";
import type { FormContent } from "../../content/types.ts";
import LazySheet, { preloadSheet } from "../LazySheet.tsx";
import { animateScrollTo } from "../../lib/motion.ts";
import { useReducedMotion } from "../../lib/useReducedMotion.ts";
import Field from "./Field.tsx";
import { catalogueNumber } from "./catalogue.ts";
import { validateField } from "./validate.ts";
import "../../styles/forms.css";

type Values = Record<string, string>;
type Errors = Record<string, string | null>;

export default function FormPage({ content }: { content: FormContent }) {
  const uid = useId();
  const reduced = useReducedMotion();
  const fields = content.groups.flatMap((group) => group.fields);
  const [values, setValues] = useState<Values>(() => Object.fromEntries(fields.map((f) => [f.name, ""])));
  const [errors, setErrors] = useState<Errors>({});
  const [open, setOpen] = useState(false);
  const [number, setNumber] = useState(0);
  const submitRef = useRef<HTMLButtonElement>(null);
  const actionRef = useRef<HTMLAnchorElement>(null);
  const preloaded = useRef(false);
  const headingId = `${uid}-sheet-heading`;
  const fieldId = (name: string) => `${uid}-${name}`;

  const check = (name: string, value: string) => {
    const field = fields.find((f) => f.name === name);
    if (!field) return;
    setErrors((prev) => ({ ...prev, [name]: validateField(field, value) }));
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    let first: string | null = null;
    for (const field of fields) {
      const message = validateField(field, values[field.name] ?? "");
      next[field.name] = message;
      if (message && first === null) first = field.name;
    }
    setErrors(next);
    if (first !== null) {
      const wrapper = document.getElementById(`${fieldId(first)}-field`);
      const input = document.getElementById(`${fieldId(first)}-input`);
      if (wrapper) {
        const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 64;
        const top = wrapper.getBoundingClientRect().top + window.scrollY - nav - 24;
        animateScrollTo(top, reduced);
      }
      input?.focus({ preventScroll: true });
      return;
    }
    setNumber(catalogueNumber(values.companyName ?? ""));
    setOpen(true);
  };

  const parts = content.sheet.body.split("{n}");

  return (
    <div className="page-container pb-16 pt-12 md:pb-24 md:pt-20">
      <div className="max-w-160">
        <h1 className="text-display">{content.heading}</h1>
        <p className="mt-6 text-lead text-ink-soft">{content.intro}</p>
        <form
          noValidate
          onSubmit={onSubmit}
          onFocus={() => {
            if (!preloaded.current) {
              preloaded.current = true;
              preloadSheet();
            }
          }}
          className="mt-12 md:mt-16"
        >
          {content.groups.map((group, index) => (
            <div key={group.heading} className={index === 0 ? "" : "mt-16 border-t border-rule pt-12"}>
            <fieldset className="min-w-0">
              <legend className="mb-8 p-0">
                <h2 className="text-h2">{group.heading}</h2>
              </legend>
              <div className="flex flex-col gap-6">
                {group.fields.map((field) => (
                  <Field
                    key={field.name}
                    id={fieldId(field.name)}
                    field={field}
                    value={values[field.name] ?? ""}
                    error={errors[field.name] ?? null}
                    onChange={(value) => {
                      setValues((prev) => ({ ...prev, [field.name]: value }));
                      if (errors[field.name]) check(field.name, value);
                    }}
                    onBlur={() => check(field.name, values[field.name] ?? "")}
                  />
                ))}
              </div>
            </fieldset>
            </div>
          ))}
          <div className="submit-bar">
            <button ref={submitRef} type="submit" className="form-button">
              {content.submit}
            </button>
          </div>
        </form>
      </div>
      <LazySheet
        open={open}
        onClose={() => setOpen(false)}
        presentation="adaptive"
        labelledBy={headingId}
        initialFocusRef={actionRef}
        returnFocusRef={submitRef}
      >
        {/* A visible way out besides the action that leaves the page. Focus starts on the action, Close is
            one Tab away (the sheet traps Tab), and closing returns focus to Submit. */}
        <div className="flex items-start justify-between gap-4">
          <h2 id={headingId} className="text-h2">
            {content.sheet.heading}
          </h2>
          <button type="button" className="nav-item -mr-3 shrink-0" onClick={() => setOpen(false)}>
            {nav.close}
          </button>
        </div>
        <p className="mt-4 text-body">
          {parts.map((part, i) => (
            <span key={i}>
              {i > 0 && <span className="tabular">{number}</span>}
              {part}
            </span>
          ))}
        </p>
        <div className="mt-8">
          <NavLink ref={actionRef} to={content.sheet.button.to} className="form-button">
            {content.sheet.button.label}
          </NavLink>
        </div>
      </LazySheet>
    </div>
  );
}
