import { getCollection } from "astro:content";
import type { Project } from "./project-schema";

/** Every project in roadmap order. Fails the build if the files contradict each other. */
export async function getProjects(): Promise<Project[]> {
  const entries = await getCollection("projects");
  const projects = entries.map((entry) => entry.data).sort((a, b) => a.order - b.order);
  checkLinks(projects);
  return projects;
}

/** Finished and published on GitHub. */
export const isShipped = (project: Project): boolean =>
  project.status === "done" && Boolean(project.githubUrl);

// Problems the schema can't see, because it only looks at one file at a time.
function checkLinks(projects: Project[]): void {
  const byId = new Map(projects.map((project) => [project.id, project]));
  const problems: string[] = [];

  for (const field of ["id", "slug", "order"] as const) {
    const seen = new Set<string | number>();
    for (const project of projects) {
      if (seen.has(project[field])) problems.push(`${field} "${project[field]}" is used twice`);
      seen.add(project[field]);
    }
  }

  for (const project of projects) {
    for (const id of project.buildsOn ?? []) {
      const base = byId.get(id);
      if (!base) problems.push(`${project.id} builds on ${id}, which doesn't exist`);
      else if (base.order >= project.order) problems.push(`${project.id} builds on ${id}, which comes later`);
    }
  }

  if (problems.length > 0) throw new Error(`Project files need fixing:\n- ${problems.join("\n- ")}`);
}

/** What to work on now: the project in progress, or else the next planned one. */
export const getMission = (projects: Project[]): Project | undefined =>
  projects.find((project) => project.status === "in-progress") ??
  projects.find((project) => project.status === "planned");
