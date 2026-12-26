import { readdir } from "node:fs/promises";
import sharp from "sharp";
import { formatDate } from "./labels";
import type { Project } from "./project-schema";
import { getProjects, isShipped } from "./projects";

const PLACEHOLDER_DATE = "1970-01-01";

/** Shipped projects, newest first. Ones without a real ship date go last. */
export const getShipped = async (): Promise<Project[]> =>
  (await getProjects())
    .filter(isShipped)
    .sort((a, b) => (b.shippedAt ?? "").localeCompare(a.shippedAt ?? ""));

/** Number shown on the header's Shipped button. */
export const shippedCount = (await getShipped()).length;

/** The ship date for display, or undefined while it's still the placeholder. */
export const shipDate = (project: Project): string | undefined =>
  project.shippedAt && project.shippedAt !== PLACEHOLDER_DATE ? formatDate(project.shippedAt) : undefined;

/** Leaves out entries that still start with "TODO". */
export const written = (list: string[] = []): string[] => list.filter((item) => !/^todo\b/i.test(item));

export interface Screenshot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * Images in public/shipped/<slug>/, sorted by file name. The name becomes the
 * caption: "01-alert-dashboard.png" reads "Alert dashboard".
 */
export async function getScreenshots(slug: string): Promise<Screenshot[]> {
  const folder = `public/shipped/${slug}`;
  const names = await readdir(folder).catch(() => []); // no folder means no screenshots
  const images = names.filter((name) => /\.(png|jpe?g|webp|avif|gif)$/i.test(name)).sort();
  return Promise.all(
    images.map(async (name) => {
      const { width, height } = await sharp(`${folder}/${name}`).metadata();
      const words = name.replace(/\.\w+$/, "").replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim();
      return {
        src: `/shipped/${slug}/${encodeURIComponent(name)}`,
        alt: words ? words[0].toUpperCase() + words.slice(1) : "Screenshot",
        width,
        height,
      };
    }),
  );
}
