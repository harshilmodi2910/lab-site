// Groups the roadmap into phases and works out where each stop sits on the route map.
import type { Project } from "./project-schema";
import { wrap } from "./skill-tree";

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

export const MAP = { width: 1200, side: 84, top: 78, row: 156, perRow: 9 };

/** The route winds down the map: left to right, then right to left, keeping each phase on one row. */
export function buildRoute(phases: Phase[]) {
  const rows: Phase[][] = [];
  for (const phase of phases) {
    const row = rows.at(-1);
    const used = row?.reduce((sum, other) => sum + other.stops.length, 0) ?? 0;
    if (row && used + phase.stops.length <= MAP.perRow) row.push(phase);
    else rows.push([phase]);
  }

  const nodes = [];
  const labels = [];
  let path = "";
  for (const [r, row] of rows.entries()) {
    const y = MAP.top + r * MAP.row;
    const back = r % 2 === 1;
    const count = row.reduce((sum, phase) => sum + phase.stops.length, 0);
    const pitch = count > 1 ? (MAP.width - 2 * MAP.side) / (count - 1) : 0;
    const at = (i: number) => (back ? MAP.width - MAP.side - i * pitch : MAP.side + i * pitch);
    const [first, last] = [at(0), at(count - 1)];
    // Between rows, the line loops around, just inside the edge of the map.
    const edge = back ? MAP.width + 8 : -8;
    path += r === 0 ? `M${first} ${y}` : `C${edge} ${y - MAP.row} ${edge} ${y} ${first} ${y}`;
    path += `H${last}`;

    let i = 0;
    for (const { id, title, stops } of row) {
      labels.push({ id, title, x: at(i) + (back ? 26 : -26), y: y - 42, anchor: back ? "end" : "start" });
      for (const stop of stops) {
        const name = stop.project.title.replace(/ \(.*\)$/, ""); // no room for a note in brackets
        nodes.push({ ...stop, x: at(i++), y, lines: wrap(name, 16, 3) });
      }
    }
  }
  return { nodes, labels, path, height: MAP.top + (rows.length - 1) * MAP.row + 90 };
}
