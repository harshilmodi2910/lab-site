import type { Project } from "./project-schema";

export const TIER_LABELS: Record<Project["tier"], string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  ai: "AI security",
  capstone: "Capstone",
  "shipped-earlier": "Shipped earlier",
};

export const STATUS_LABELS: Record<Project["status"], string> = {
  planned: "Planned",
  "in-progress": "In progress",
  blocked: "Blocked",
  done: "Done",
  postponed: "Postponed",
};

export const formatHours = (hours: number): string =>
  hours === 0 ? "Hours not recorded" : `${hours} hours`;

/** "2026-01-31" becomes "Jan 31, 2026". */
export const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** Splits "AWS cloud detection (CloudTrail into Wazuh)" into its name and the detail after it, and picks a headline size. */
export function splitTitle(title: string): { name: string; detail?: string; size?: "long" | "longer" } {
  const [, name, detail] = /^(.*?)(?: \((.*)\))?$/.exec(title)!;
  return { name, detail, size: name.length > 22 ? "longer" : name.length > 14 ? "long" : undefined };
}
