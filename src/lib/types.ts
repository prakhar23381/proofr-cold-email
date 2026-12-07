import { z } from "zod";

export const EmailStatus = z.enum(["verified", "likely", "catch-all", "unverified", "invalid"]);
export type EmailStatus = z.infer<typeof EmailStatus>;

export const FounderEmail = z.object({
  address: z.string().email(),
  status: EmailStatus,
  confidence: z.number().min(0).max(1),
  method: z.string(),
  mxProvider: z.string().optional(),
  checkedAt: z.string(),
});
export type FounderEmail = z.infer<typeof FounderEmail>;

export const Founder = z.object({
  id: z.string(),
  name: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  role: z.string(),
  education: z.array(z.object({ school: z.string(), degree: z.string().optional() })).default([]),
  pastCompanies: z.array(z.object({ name: z.string(), role: z.string().optional() })).default([]),
  highlights: z.array(z.string()).default([]),
  linkedin: z.string().url().optional(),
  email: FounderEmail.optional(),
  sources: z.array(z.string().url()).min(1),
});
export type Founder = z.infer<typeof Founder>;

export const Stage = z.enum(["seed", "series-a", "series-b", "series-c", "growth", "unknown"]);
export type Stage = z.infer<typeof Stage>;

export const Startup = z.object({
  id: z.string(),
  name: z.string(),
  website: z.string().url(),
  domain: z.string(),
  city: z.string().optional(),
  sectors: z.array(z.string()).min(1),
  tags: z.array(z.string()).default([]),
  stage: Stage,
  founded: z.number().optional(),
  investors: z.array(z.string()).default([]),
  oneLiner: z.string(),
  techStack: z.array(z.string()).default([]),
  hiringUrl: z.string().url().optional(),
  whyWorkHere: z.string(),
  founders: z.array(Founder).min(1),
  sources: z.array(z.string().url()).min(1),
});
export type Startup = z.infer<typeof Startup>;

export const ProfileFacts = z.object({
  name: z.string().default(""),
  email: z.string().default(""),
  headline: z.string().default(""),
  education: z.array(z.object({ school: z.string(), canonical: z.string(), degree: z.string().optional(), year: z.string().optional() })).default([]),
  companies: z.array(z.object({ name: z.string(), canonical: z.string(), role: z.string().optional() })).default([]),
  skills: z.array(z.string()).default([]),
  interests: z.array(z.string()).default([]),
  projects: z.array(z.object({ name: z.string(), summary: z.string() })).default([]),
  links: z.object({ github: z.string().optional(), linkedin: z.string().optional(), portfolio: z.string().optional() }).default({}),
  prefs: z
    .object({
      roles: z.array(z.string()).default([]),
      sectors: z.array(z.string()).default([]),
      cities: z.array(z.string()).default([]),
      stages: z.array(Stage).default([]),
    })
    .default({ roles: [], sectors: [], cities: [], stages: [] }),
  pitch: z.string().default(""),
  /** Per-topic proof from the CV, e.g. hiring -> "designed an AI-powered applicant tracking system at Talnt" */
  evidence: z.array(z.object({ topic: z.string(), text: z.string(), source: z.string() })).default([]),
});
export type ProfileFacts = z.infer<typeof ProfileFacts>;

export type ReasonKind = "school" | "company" | "sector" | "skills" | "interest" | "city" | "stage" | "founder-path";

export type Reason = {
  kind: ReasonKind;
  weight: number;
  /** Short chip label, e.g. "Both IIT Delhi" */
  label: string;
  /** Full first-person sentence usable inside an email; only set when it is a true, specific statement */
  sentence?: string;
};

export type Match = {
  founderId: string;
  startupId: string;
  score: number;
  reasons: Reason[];
};
