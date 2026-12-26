import { diagramHash } from "./diagram-theme";
import type { Project } from "./project-schema";

const files = import.meta.glob<string>("../diagrams/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** The project's saved SVG. Fails the build if it no longer matches the Mermaid source. */
export function getDiagram(project: Project): { svg: string; width: number } {
  const svg = files[`../diagrams/${project.slug}.svg`];
  if (!svg?.includes(`data-hash="${diagramHash(project.diagram)}"`)) {
    throw new Error(`The diagram for ${project.id} is ${svg ? "out of date" : "missing"}. Run: npm run diagrams`);
  }
  return { svg, width: Number(/ width="(\d+)"/.exec(svg)?.[1]) };
}
