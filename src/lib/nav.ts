import { heldCount } from "./certs";

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  count?: number; // a small number beside the label
}

// Used by both the desktop header and the mobile tab bar.
export const NAV: NavItem[] = [
  { label: "Dashboard", href: "/", icon: "lucide:layout-dashboard" },
  { label: "Projects", href: "/projects/", icon: "lucide:folder-kanban" },
  { label: "Roadmap", href: "/roadmap/", icon: "lucide:route" },
  { label: "Certs", href: "/certifications/", icon: "lucide:award", count: heldCount },
];

/** True when `href` is the current page or a parent of it. */
export function isCurrent(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return `${pathname.replace(/\/$/, "")}/`.startsWith(href);
}
