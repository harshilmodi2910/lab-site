// Works out where each project sits on the skill tree and how the lines run.
import { STATUS_LABELS } from "./labels";
import { type Project, TIERS } from "./project-schema";

export const TREE = { width: 1152, node: { width: 164, height: 72 }, top: 44, row: 90 };
const ORDER = ["shipped-earlier", ...TIERS.filter((tier) => tier !== "shipped-earlier")] as const;

export interface TreeNode {
  project: Project;
  x: number;
  y: number;
  lines: string[];
  summary: string;
}

export function buildTree(projects: Project[]) {
  const columns = ORDER.map((tier) => ({ tier, projects: projects.filter((project) => project.tier === tier) })).filter(
    (column) => column.projects.length > 0,
  );
  const rows = Math.max(...columns.map((column) => column.projects.length));
  const pitch = columns.length > 1 ? (TREE.width - TREE.node.width) / (columns.length - 1) : 0;

  const nodes = columns.flatMap((column, c) =>
    column.projects.map((project, r): TreeNode => {
      // Shorter columns are centered against the tallest one.
      const y = TREE.top + (r + (rows - column.projects.length) / 2) * TREE.row;
      return { project, x: c * pitch, y, lines: wrap(project.title), summary: summarize(project, projects) };
    }),
  );

  const byId = new Map(nodes.map((node) => [node.project.id, node]));
  const edges = nodes.flatMap((node) =>
    (node.project.buildsOn ?? []).map((id) => ({
      from: id,
      to: node.project.id,
      path: connect(byId.get(id)!, node),
    })),
  );

  return {
    columns: columns.map((column, c) => ({ ...column, x: c * pitch })),
    nodes,
    edges,
    height: TREE.top + rows * TREE.row,
  };
}

function connect(from: TreeNode, to: TreeNode): string {
  const { width, height } = TREE.node;
  const y1 = from.y + height / 2;
  const y2 = to.y + height / 2;
  if (from.x === to.x) {
    // Same column: bow out to the left, further for longer jumps.
    const bow = from.x - 12 - Math.min(14, Math.abs(y2 - y1) / 24);
    return `M${from.x} ${y1}C${bow} ${y1} ${bow} ${y2} ${to.x} ${y2}`;
  }
  const forward = to.x > from.x;
  const x1 = forward ? from.x + width : from.x;
  const x2 = forward ? to.x : to.x + width;
  const middle = (x1 + x2) / 2;
  return `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
}

/** Splits a title over a few lines, because SVG text doesn't wrap by itself. */
export function wrap(title: string, limit = 20, most = 2): string[] {
  const lines = [""];
  for (const word of title.split(" ")) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (line.length <= limit || !lines.at(-1)) lines[lines.length - 1] = line;
    else lines.push(word);
  }
  if (lines.length <= most) return lines;
  return [...lines.slice(0, most - 1), `${lines[most - 1].slice(0, limit - 1)}…`];
}

function summarize(project: Project, projects: Project[]): string {
  const next = projects.filter((other) => other.buildsOn?.includes(project.id)).map((other) => other.id);
  return [
    `${project.id} ${project.title}: ${STATUS_LABELS[project.status].toLowerCase()}`,
    project.buildsOn?.length && `builds on ${project.buildsOn.join(", ")}`,
    next.length > 0 && `leads to ${next.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
