// The rules every file in src/content/projects must follow.
// A file that breaks one fails the build with a message naming the field.
import { z } from "astro/zod";
import { TOOL_ICON_NAMES } from "./icons.ts";

export const TIERS = [
  "beginner",
  "intermediate",
  "advanced",
  "ai",
  "capstone",
  "shipped-earlier",
] as const;

export const STATUSES = ["planned", "in-progress", "blocked", "done", "postponed"] as const;

export const TAGS = ["SOC", "GRC", "Cloud", "AI", "Offensive", "Network", "Forensics"] as const;

export const text = z.string().trim().min(1);

// YAML turns an unquoted 2026-01-31 into a Date, so accept both forms.
export const isoDate = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z.iso.date("Use a date like 2026-01-31"),
);

export const projectId = z.string().regex(/^(LAB|AI|CAP|SHP)-\d{2}$/, "Use an ID like LAB-06");

// strictObject rejects unknown fields, which catches typos like "githubURL".
export const projectSchema = z
  .strictObject({
    id: projectId,
    title: text,
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase words joined by hyphens"),
    tier: z.enum(TIERS),
    order: z.number().int().positive(),
    status: z.enum(STATUSES),
    tags: z.array(z.enum(TAGS)).min(1),
    tools: z
      .array(z.strictObject({ name: text, icon: z.enum(TOOL_ICON_NAMES), docs: z.url().optional() }))
      .min(1),
    objective: text,
    whyItMatters: text,
    hoursEstimate: z.number().nonnegative(), // 0 means "not recorded"
    hoursSpent: z.number().positive().optional(), // the real total, shown once shipped
    jobImpact: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    hardware: text.optional(),
    cost: text.optional(),
    buildsOn: z.array(projectId).optional(),
    steps: z.array(z.strictObject({ text, done: z.boolean() })),
    deliverables: z.array(text),
    keepOut: z.array(text),
    mappings: z
      .strictObject({
        attack: z.array(z.string().regex(/^T\d{4}(\.\d{3})?$/, "Use an ID like T1110.001")).optional(),
        nistCsf: z
          .array(z.string().regex(/^(GV|ID|PR|DE|RS|RC)\.[A-Z]{2}(-\d{2})?$/, "Use an ID like DE.CM or DE.CM-01"))
          .optional(),
        aiRmf: z.array(z.enum(["GOVERN", "MAP", "MEASURE", "MANAGE"])).optional(),
      })
      .optional(),
    resources: z.array(z.strictObject({ label: text, url: z.url() })).optional(),
    diagram: z.string().regex(/^flowchart (LR|TD)\n/, "Start with 'flowchart LR' or 'flowchart TD'"),
    githubUrl: z.url().optional(),
    shippedAt: isoDate.optional(),
    highlights: z.array(text).max(5).optional(), // 3 to 5 bullets on what it does
    learned: z.array(text).optional(),
    differently: z.array(text).optional(),
    brokeAndFixed: z.array(text).optional(),
    log: z.array(z.strictObject({ date: isoDate, note: text })).optional(),
    updatedAt: isoDate,
  })
  .superRefine((project, ctx) => {
    if (project.status !== "done") return;
    for (const field of ["githubUrl", "shippedAt"] as const) {
      if (!project[field]) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${project.id} is done, so it needs ${field}`,
        });
      }
    }
  });

export type Project = z.infer<typeof projectSchema>;
