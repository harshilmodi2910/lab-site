// Groups the roadmap into phases and works out where each stop sits on the orbit dial.
import type { Project } from "./project-schema";

// Each phase runs up to and including its `until` project. The last one takes the rest.
const PHASES: { title: string; blurb: string; until?: string }[] = [
  {
    title: "Build the detection lab",
    blurb: "Set up a safe lab, attack it, and learn to catch those attacks in Wazuh and Suricata.",
    until: "CAP-01",
  },
  {
    title: "Audit and cloud",
    blurb: "Find and fix weaknesses, take the same skills to AWS, then run a full NIST CSF 2.0 assessment.",
    until: "CAP-05",
  },
  {
    title: "Identity and Zero Trust",
    blurb: "Segment the network, lock down sign-ins, and score the result against CISA's model.",
    until: "CAP-06",
  },
  {
    title: "AI security",
    blurb: "Attack a language model, assess its risks, then put one to work on alert triage.",
    until: "CAP-04",
  },
  { title: "Extra labs", blurb: "More practice for when the main route is finished." },
];

export interface Stop {
  project: Project;
  number: number;
}

export interface Phase {
  id: string;
  title: string;
  blurb: string;
  stops: Stop[];
  hoursLeft: number;
}

/** Work still to do. Finished and postponed projects don't count. */
export const hoursLeft = (projects: Project[]): number =>
  projects
    .filter(({ status }) => status !== "done" && status !== "postponed")
    .reduce((sum, project) => sum + project.hoursEstimate, 0);

export function getPhases(projects: Project[]): Phase[] {
  const stops = projects.map((project, i): Stop => ({ project, number: i + 1 }));
  let start = 0;
  return PHASES.map(({ title, blurb, until }, i) => {
    const end = until ? stops.findIndex(({ project }) => project.id === until) + 1 : stops.length;
    if (until && end <= start) throw new Error(`Roadmap phase "${title}" can't end at ${until}. Check src/lib/roadmap.ts`);
    const group = stops.slice(start, end);
    start = end;
    return { id: `phase-${i + 1}`, title, blurb, stops: group, hoursLeft: hoursLeft(group.map((stop) => stop.project)) };
  }).filter((phase) => phase.stops.length > 0);
}

// The orbit dial: one ring per phase, with its stops spread evenly around it.
const ORBIT = { inner: 98, outer: 276 };

export function buildOrbits(phases: Phase[]) {
  const gap = phases.length > 1 ? (ORBIT.outer - ORBIT.inner) / (phases.length - 1) : 0;
  return phases.map((phase, i) => ({
    ...phase,
    radius: ORBIT.inner + i * gap,
    stops: phase.stops.map((stop, j) => ({ ...stop, angle: (j * 360) / phase.stops.length })),
  }));
}
