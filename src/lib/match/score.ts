import { COMPANIES, SCHOOLS, SECTOR_LABELS, TOPICS, canonicalize, topicsIn } from "../dict";
import type { Founder, Match, ProfileFacts, Reason, Startup } from "../types";

/**
 * Explainable ranking. Every point comes from a named signal, and every signal
 * produces a Reason whose label is shown in the UI and whose sentence (when set)
 * is a true first-person statement the email composer may use.
 */
export const WEIGHTS = {
  school: 25,
  company: 20,
  founderPath: 12,
  sector: 15,
  skills: 15,
  interest: 10, // per shared topic, max 2
  city: 3,
  stage: 2,
  technicalFounder: 3,
} as const;

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const isStudent = (p: ProfileFacts) => p.education.some((e) => e.year && Number(e.year) >= new Date().getFullYear());

export function startupTopics(s: Startup): string[] {
  return topicsIn([s.oneLiner, ...s.tags, ...s.sectors].join(" "));
}

export function scoreFounder(p: ProfileFacts, s: Startup, f: Founder): Match {
  const reasons: Reason[] = [];
  const userSchools = new Set(p.education.map((e) => e.canonical));
  const userCompanies = new Map(p.companies.map((c) => [c.canonical, c]));
  const evidence = new Map(p.evidence.map((e) => [e.topic, e]));

  // 1. Same school
  for (const e of f.education) {
    const canon = canonicalize(e.school, SCHOOLS);
    if (userSchools.has(canon)) {
      reasons.push({
        kind: "school",
        weight: WEIGHTS.school,
        label: `Both ${canon}`,
        sentence: isStudent(p) ? `I'm currently a student at ${canon}, where you studied too.` : `I'm a fellow ${canon} alum.`,
      });
      break;
    }
  }

  // 2. Same past company
  for (const c of f.pastCompanies) {
    const canon = canonicalize(c.name, COMPANIES);
    const mine = userCompanies.get(canon);
    if (mine) {
      reasons.push({
        kind: "company",
        weight: WEIGHTS.company,
        label: `Both worked at ${canon}`,
        sentence: `I saw you were at ${canon}; I worked there too${mine.role ? ` as ${mine.role}` : ""}.`,
      });
      break;
    }
  }

  // 3. Founder's own path overlaps the user's evidence (e.g. founder built an ATS, user designed one)
  let founderPathTopic: string | null = null;
  const founderTopics = topicsIn([...f.highlights, ...f.pastCompanies.map((c) => `${c.name} ${c.role ?? ""}`)].join(" "));
  for (const t of founderTopics) {
    const ev = evidence.get(t);
    if (!ev) continue;
    // only highlights phrased as an action ("Built X", "Co-founded Y") read correctly after "you"
    const highlight = f.highlights.find((h) => topicsIn(h).includes(t) && /^(\S+ed|Built|Ran|Sold|Grew|Began|Led|Took|Made|Won|Wrote|Taught|Co-founded)\b/.test(h));
    if (!highlight) continue;
    reasons.push({
      kind: "founder-path",
      weight: WEIGHTS.founderPath,
      label: `${f.firstName} also worked on ${TOPICS[t].label}`,
      sentence: `I read that you ${lowerFirst(highlight)}; I ${ev.text}, so that part of your story stood out to me.`,
    });
    founderPathTopic = t;
    break;
  }

  // 4. Sector the user said they want
  const sectorHits = s.sectors.filter((x) => p.prefs.sectors.includes(x));
  if (sectorHits.length) {
    reasons.push({ kind: "sector", weight: WEIGHTS.sector, label: `${capitalize(SECTOR_LABELS[sectorHits[0]] ?? sectorHits[0])}, a sector you picked` });
  }

  // 5. Tech stack overlap (only for startups with a publicly known stack)
  const stack = new Set(s.techStack.map((x) => x.toLowerCase()));
  const shared = p.skills.filter((k) => stack.has(k.toLowerCase()));
  if (shared.length) {
    const top = shared.slice(0, 3);
    reasons.push({
      kind: "skills",
      weight: Math.min(WEIGHTS.skills, 5 * shared.length),
      label: `Uses ${list(top)}`,
      sentence: `${s.name}'s stack (${list(top)}) is what I build with day to day.`,
    });
  }

  // 6. Shared topics, each backed by CV evidence
  const topics = startupTopics(s).filter((t) => evidence.has(t) && t !== founderPathTopic).slice(0, 2);
  for (const t of topics) {
    const ev = evidence.get(t)!;
    reasons.push({
      kind: "interest",
      weight: WEIGHTS.interest,
      label: `${capitalize(TOPICS[t].label)}, like your ${ev.source.split(/\s+[–-]\s+/)[0]}`,
      sentence: `I've been working on ${TOPICS[t].label} myself: I ${ev.text}.`,
    });
  }

  // 7. Small preferences
  if (s.city && p.prefs.cities.some((c) => c.toLowerCase() === s.city!.toLowerCase())) {
    reasons.push({ kind: "city", weight: WEIGHTS.city, label: `Based in ${s.city}` });
  }
  if (p.prefs.stages.includes(s.stage)) {
    reasons.push({ kind: "stage", weight: WEIGHTS.stage, label: `${s.stage.replace("-", " ")} stage, as you prefer` });
  }

  let score = reasons.reduce((a, r) => a + r.weight, 0);
  // Engineering seekers: slight preference for the technical co-founder, as a tie-break
  const wantsEng = p.prefs.roles.some((r) => /engineer|developer|sde|software|backend|frontend|full.?stack/i.test(r));
  if (score > 0 && wantsEng && /cto|technology|engineering/i.test(f.role)) score += WEIGHTS.technicalFounder;
  // Reachability tie-break: a verified email ranks above a guess
  score += (f.email?.confidence ?? 0) * 2;

  return { founderId: f.id, startupId: s.id, score: Math.min(100, Math.round(score)), reasons: reasons.sort((a, b) => b.weight - a.weight) };
}

export function rankMatches(p: ProfileFacts, startups: Startup[], opts: { perStartup?: number } = {}): Match[] {
  const per = opts.perStartup ?? 1;
  const out: Match[] = [];
  for (const s of startups) {
    const ms = s.founders.map((f) => scoreFounder(p, s, f)).sort((a, b) => b.score - a.score);
    out.push(...ms.slice(0, per));
  }
  return out.sort((a, b) => b.score - a.score || b.reasons.length - a.reasons.length);
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
