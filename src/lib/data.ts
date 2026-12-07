import "server-only";
import rawStartups from "../../data/startups.json";
import verification from "../../data/email-verification.json";
import type { EmailStatus, Founder, Startup } from "./types";

type VerificationRow = {
  founderId: string;
  address: string | null;
  status: EmailStatus;
  confidence: number;
  method: string;
  checkedAt: string;
};

const byFounder = new Map<string, VerificationRow>(
  (verification.founders as VerificationRow[]).map((r) => [r.founderId, r]),
);
const providerByDomain = new Map<string, string>(verification.domains.map((d) => [d.domain, d.provider]));

/** Full records, emails included. Server-only: never send these to the client as-is. */
export const STARTUPS: Startup[] = (rawStartups as unknown as Startup[]).map((s) => ({
  ...s,
  founders: s.founders.map((f) => {
    const v = byFounder.get(f.id);
    if (!v || !v.address) return { ...f, education: f.education ?? [], pastCompanies: f.pastCompanies ?? [], highlights: f.highlights ?? [] };
    return {
      ...f,
      education: f.education ?? [],
      pastCompanies: f.pastCompanies ?? [],
      highlights: f.highlights ?? [],
      email: { address: v.address, status: v.status, confidence: v.confidence, method: v.method, checkedAt: v.checkedAt, mxProvider: providerByDomain.get(s.domain) },
    };
  }),
}));

export const STARTUP_BY_ID = new Map(STARTUPS.map((s) => [s.id, s]));
export const FOUNDER_BY_ID = new Map<string, { founder: Founder; startup: Startup }>(
  STARTUPS.flatMap((s) => s.founders.map((f) => [f.id, { founder: f, startup: s }] as const)),
);

export function maskEmail(address: string): string {
  const [local, domain] = address.split("@");
  return `${local.slice(0, 2)}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

/** Client-safe copy: email addresses are masked. */
export function publicStartups(): Startup[] {
  return STARTUPS.map((s) => ({
    ...s,
    founders: s.founders.map((f) => (f.email ? { ...f, email: { ...f.email, address: maskEmail(f.email.address) } } : f)),
  }));
}

export const VERIFICATION_STATS = verification.stats;
