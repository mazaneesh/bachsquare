import { NavLink } from "react-router";
import type { Action } from "../content/types";

type Props = {
  action: Action;
  variant?: "primary" | "secondary";
  size?: "hero" | "nav";
  className?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
};

export default function Button({ action, variant = "primary", size = "hero", className = "", onClick }: Props) {
  const cls = `btn ${variant === "primary" ? "btn-primary" : "btn-secondary"} ${size === "nav" ? "btn-nav" : ""} ${className}`;
  return (
    <NavLink to={action.to} className={cls} onClick={onClick}>
      {action.label}
    </NavLink>
  );
}
