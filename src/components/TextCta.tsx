import { NavLink } from "react-router";
import type { Action } from "../content/types";

/** A text call to action with a small arrow (.text-cta in site.css). */
export default function TextCta({ action, className = "" }: { action: Action; className?: string }) {
  return (
    <NavLink to={action.to} className={`text-cta ${className}`}>
      {action.label}
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="text-cta-arrow">
        <path
          d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </NavLink>
  );
}
