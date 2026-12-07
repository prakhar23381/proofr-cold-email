import type { Draft, Length, Tone } from "./email/compose";
import type { Match, ProfileFacts, Startup } from "./types";

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `Request failed (${r.status})`);
  return j as T;
}

export async function parseCv(file: File): Promise<ProfileFacts> {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch("/api/parse-cv", { method: "POST", body: fd });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? "Could not read this CV");
  return j.profile;
}
export const parseText = (text: string) => post<{ profile: ProfileFacts }>("/api/parse-cv", { text }).then((r) => r.profile);

export type Stats = { startups: number; founders: number; verified: number; catchAll: number; unverified: number; invalid: number; catchAllDomains: number; domainsWithMx: number };
export async function getStartups(): Promise<{ startups: Startup[]; stats: Stats }> {
  const r = await fetch("/api/startups");
  return r.json();
}
export const getMatches = (profile: ProfileFacts) => post<{ matches: Match[] }>("/api/match", { profile, perStartup: 3 }).then((r) => r.matches);
export const getDraft = (profile: ProfileFacts, founderId: string, tone: Tone, length: Length) =>
  post<{ draft: Draft; match: Match }>("/api/draft", { profile, founderId, tone, length });

export type SendResponse =
  | { ok: true; mode: "smtp"; deliveredTo: string; wouldGoTo: string }
  | { ok: false; mode: "compose"; composeUrl: string; reason: string; wouldGoTo: string };
export const sendTest = (founderId: string, subject: string, body: string) => post<SendResponse>("/api/send", { founderId, subject, body });
