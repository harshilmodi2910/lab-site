import { getCollection } from "astro:content";
import { DEMANDS, type Cert } from "./cert-schema";
import { getProjects } from "./projects";

export const DOMAINS: Record<Cert["domain"], { label: string; title: string; icon: string }> = {
  cyber: { label: "Cyber", title: "Cybersecurity", icon: "lucide:shield" },
  grc: { label: "GRC", title: "Governance, risk and compliance", icon: "lucide:scale" },
  cloud: { label: "Cloud", title: "Cloud and cloud security", icon: "lucide:cloud" },
  iam: { label: "IAM", title: "Identity and access", icon: "lucide:key-round" },
  ai: { label: "AI", title: "AI and AI security", icon: "lucide:brain-circuit" },
  pm: { label: "PM", title: "Project management", icon: "lucide:kanban" },
};

export const LEVELS: Record<Cert["level"], string> = { 1: "Entry", 2: "Associate", 3: "Advanced", 4: "Expert" };

export const PLANS: Record<Cert["plan"], { label: string; icon?: string }> = {
  held: { label: "Held", icon: "lucide:badge-check" },
  next: { label: "Next", icon: "lucide:target" },
  consider: { label: "Consider" },
  optional: { label: "Optional" },
  later: { label: "Later", icon: "lucide:hourglass" },
  "much-later": { label: "Much later", icon: "lucide:hourglass" },
  skip: { label: "Skip", icon: "lucide:ban" },
};

/** The order I plan to take them in. Shown as "My path". */
export const PATH: { when: string; note: string; certs: { id: string; label: string }[] }[] = [
  {
    when: "Next",
    note: "CySA+ or SC-200, pick one",
    certs: [{ id: "comptia-cysa", label: "CySA+" }, { id: "ms-sc200", label: "SC-200" }],
  },
  { when: "Alongside", note: "CCSK", certs: [{ id: "csa-ccsk", label: "CCSK" }] },
  {
    when: "Once working",
    note: "SC-300 or AWS SAA, plus AIGP for AI governance",
    certs: [{ id: "ms-sc300", label: "SC-300" }, { id: "aws-saa", label: "AWS SAA" }, { id: "iapp-aigp", label: "AIGP" }],
  },
  {
    when: "After 3 to 5 yrs",
    note: "CISA or CRISC, CISSP, then CCSP",
    certs: [
      { id: "isaca-cisa", label: "CISA" },
      { id: "isaca-crisc", label: "CRISC" },
      { id: "isc2-cissp", label: "CISSP" },
      { id: "isc2-ccsp", label: "CCSP" },
    ],
  },
  { when: "Much later", note: "AAISM", certs: [{ id: "isaca-aaism", label: "AAISM" }] },
];

/** Every cert, easiest first and then most in demand. Fails the build if a file points at something that doesn't exist. */
export async function getCerts(): Promise<Cert[]> {
  const certs = (await getCollection("certs")).map((entry) => entry.data);
  const ids = new Set(certs.map((cert) => cert.id));
  const projects = new Set((await getProjects()).map((project) => project.id));
  const problems = [
    ...certs.filter((cert, i) => certs.findIndex(({ id }) => id === cert.id) !== i).map(({ id }) => `id "${id}" is used twice`),
    ...certs.flatMap(({ id, relatedProjects = [] }) =>
      relatedProjects.filter((project) => !projects.has(project)).map((project) => `${id} lists ${project}, which doesn't exist`),
    ),
    ...PATH.flatMap((step) => step.certs).filter(({ id }) => !ids.has(id)).map(({ id }) => `the path lists ${id}, which doesn't exist`),
  ];
  if (problems.length > 0) throw new Error(`Cert files need fixing:\n- ${problems.join("\n- ")}`);
  return certs.sort(
    (a, b) => a.level - b.level || DEMANDS.indexOf(a.demand) - DEMANDS.indexOf(b.demand) || a.name.localeCompare(b.name),
  );
}

export const isHeld = (cert: Cert): boolean => cert.plan === "held";

/** Number shown on the Certs link. */
export const heldCount = (await getCerts()).filter(isHeld).length;

/** The first cert on the path that isn't held yet. */
export const nextOnPath = (certs: Cert[]) =>
  PATH.flatMap((step) => step.certs).find(({ id }) => !certs.some((cert) => cert.id === id && isHeld(cert)));

/** A date from a cert file for display: "Oct 2025", "Oct 5, 2025", or undefined while it's still TODO. */
export function certDate(date?: string): string | undefined {
  if (!date || date === "TODO") return undefined;
  const day = date.length > 7 ? ({ day: "numeric" } as const) : {};
  return new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "short", ...day, timeZone: "UTC" });
}

/** A field that's been filled in, or undefined while it's still TODO. */
export const filled = (value?: string): string | undefined => (value === "TODO" ? undefined : value);
