// The rules every file in src/content/certs must follow.
import { z } from "astro/zod";
import { isoDate, projectId, text } from "./project-schema.ts";

export const CERT_DOMAINS = ["cyber", "grc", "cloud", "iam", "ai", "pm"] as const;
export const CERT_PLANS = ["held", "next", "consider", "optional", "later", "much-later", "skip"] as const;
export const DEMANDS = ["highest", "high", "medium", "low"] as const;

const rating = z.enum(["high", "medium", "low"]);
const todo = z.literal("TODO"); // a blank to fill in later. The page says so instead of making something up.
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a date like 2026-01-31 or a month like 2026-01");

export const certSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase words joined by hyphens"),
    name: text,
    issuer: text,
    domain: z.enum(CERT_DOMAINS),
    level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), // Entry, Associate, Advanced, Expert
    demand: z.enum(DEMANDS),
    demandCount: z.number().int().positive().optional(), // only where real data exists
    demandSource: z.enum(["cyberseek", "estimate"]),
    demandNote: text.optional(),
    respect: rating,
    skillValue: rating,
    skillNote: text.optional(),
    experience: text,
    plan: z.enum(CERT_PLANS),
    fit: text,
    relatedProjects: z.array(projectId).optional(),
    url: z.url().optional(),
    renamedFrom: text.optional(),
    earnedDate: z.union([todo, month, isoDate]).optional(), // held certs only
    expiresDate: z.union([todo, isoDate]).optional(),
    verifyUrl: z.union([todo, z.url()]).optional(),
    isNew: z.boolean().optional(), // launched in 2025 or 2026
  })
  .superRefine((cert, ctx) => {
    const problem = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message: `${cert.id}: ${message}` });

    if (cert.demandCount && cert.demandSource !== "cyberseek") {
      problem("demandCount", "a count needs demandSource: cyberseek");
    }
    if (cert.plan === "held" && !cert.earnedDate) {
      problem("earnedDate", "a held cert needs earnedDate. Write TODO if you don't have it yet");
    }
    if (cert.plan !== "held") {
      for (const field of ["earnedDate", "expiresDate", "verifyUrl"] as const) {
        if (cert[field]) problem(field, "only held certs can have this");
      }
    }
  });

export type Cert = z.infer<typeof certSchema>;
