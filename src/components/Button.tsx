import { NavLink } from "react-router";
import type { Action } from "../content/types";

type Props = {
  action: Action;
  variant?: "primary" | "secondary";
  size?: "hero" | "nav";
  className?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
};

/**
 * Sets the Greek program letters in the display serif, as .hero-greek does in the hero line. One
 * wrapping span, because .btn is a flex container: bare text runs would become separate flex items
 * and lose the space before the Greek. The accessible name does not change.
 */
export function ButtonLabel({ text }: { text: string }) {
  return (
    <span>
      {text.split(/([Ͱ-Ͽ]+)/u).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="btn-greek">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}

export default function Button({ action, variant = "primary", size = "hero", className = "", onClick }: Props) {
  const cls = `btn ${variant === "primary" ? "btn-primary" : "btn-secondary"} ${size === "nav" ? "btn-nav" : ""} ${className}`;
  return (
    <NavLink to={action.to} className={cls} onClick={onClick}>
      <ButtonLabel text={action.label} />
    </NavLink>
  );
}
