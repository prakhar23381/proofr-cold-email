import { SECTOR_LABELS } from "../dict";
import type { Founder, Match, ProfileFacts, Reason, Startup } from "../types";

export type Tone = "warm" | "direct" | "formal";
export type Length = "short" | "standard";

export type Segment = { text: string; from?: "you" | "founder" | "startup" | "shared"; fact?: string };

export type Draft = {
  subject: string;
  /** The body as paragraphs of sentences, each tagged with the fact it came from (for highlighting) */
  paragraphs: Segment[][];
  subjects: string[];
  body: string;
  /** Every fact the email relies on, with where it came from. Nothing else is claimed. */
  factsUsed: { fact: string; from: "you" | "founder" | "startup" | "shared" }[];
  wordCount: number;
};

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const withArticle = (s: string) => (/^(a|an|the)\s/i.test(s) ? s : `${/^[aeiou]/i.test(s) ? "an" : "a"} ${s}`);
const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? "";

/**
 * Deterministic, fact-grounded email. The only claims are:
 *  - reason sentences produced by the matcher (each true on both sides), and
 *  - the user's own extracted/edited profile facts, and
 *  - the startup's public one-liner.
 */
export function composeEmail(p: ProfileFacts, s: Startup, f: Founder, m: Match, tone: Tone = "warm", length: Length = "standard"): Draft {
  const facts: Draft["factsUsed"] = [];
  const me = firstName(p.name) || "there";
  const school = p.education[0];
  const student = school?.year && Number(school.year) >= new Date().getFullYear();
  const role = (p.headline.split(/\s[–|-]\s|\|/)[0] || "software engineer").trim().toLowerCase();
  const ask = withArticle(lowerFirst(p.prefs.roles[0] || "software engineering internship"));

  const withSentence = m.reasons.filter((r): r is Reason & { sentence: string } => Boolean(r.sentence));
  const personal = withSentence.filter((r) => r.kind === "school" || r.kind === "company" || r.kind === "founder-path");
  const hook = personal[0];
  const rest = withSentence.filter((r) => r !== hook).slice(0, length === "short" ? 1 : 2);

  const greet = tone === "formal" ? `Dear ${f.firstName},` : `Hi ${f.firstName},`;

  const intro = school
    ? `I'm ${me}, ${withArticle(lowerFirst(role))} ${student ? `studying at ${school.canonical}${school.year ? ` (graduating ${school.year})` : ""}` : `and ${school.canonical} graduate`}.`
    : `I'm ${me}, ${withArticle(lowerFirst(role))}.`;
  if (school) facts.push({ fact: `${school.canonical}${school.year ? `, ${school.year}` : ""}`, from: "you" });
  if (p.headline) facts.push({ fact: p.headline, from: "you" });

  const sector = SECTOR_LABELS[s.sectors[0]] ?? s.sectors[0];
  const why =
    tone === "direct"
      ? `${s.name} (${lowerFirst(s.oneLiner.replace(/\.$/, ""))}) is near the top of my list of Indian ${sector} startups.`
      : `I came across ${s.name} while researching Indian ${sector} startups, and I like what you're building: ${lowerFirst(s.oneLiner.replace(/\.$/, ""))}.`;
  facts.push({ fact: s.oneLiner, from: "startup" });

  type Seg = Segment;
  const lines: Seg[] = [];
  if (hook) {
    lines.push({ text: hook.sentence, from: "shared", fact: hook.label });
    facts.push({ fact: hook.label, from: "shared" });
  }
  lines.push({ text: intro, from: "you", fact: [school ? `${school.canonical}${school.year ? `, class of ${school.year}` : ""}` : "", p.headline].filter(Boolean).join(" · ") });
  if (length === "standard" || !hook) lines.push({ text: why, from: "startup", fact: `${s.name}: ${s.oneLiner}` });
  for (const r of rest) {
    lines.push({ text: r.sentence, from: "shared", fact: r.label });
    facts.push({ fact: r.label, from: "shared" });
  }
  // Credibility line from the user's own projects if the reasons didn't already cover their work
  if (rest.length === 0 && p.evidence[0]) {
    lines.push({ text: `Most recently, I ${p.evidence[0].text}.`, from: "you", fact: `From your CV: ${p.evidence[0].source}` });
    facts.push({ fact: p.evidence[0].text, from: "you" });
  }

  const askLine =
    tone === "formal"
      ? `I would be grateful for a brief conversation about ${ask} at ${s.name}, at your convenience.`
      : tone === "direct"
        ? `Is ${s.name} open to ${ask}? If so, I'd love 15 minutes to show you what I've built.`
        : `Would you be open to a 15-minute chat about ${ask} at ${s.name}? Happy to share more about my work.`;
  lines.push({ text: askLine, fact: "Your ask (from your preferences)", from: "you" });

  const sign = tone === "formal" ? "Kind regards," : tone === "direct" ? "Best," : "Thanks,";
  const links = [p.links.github, p.links.linkedin, p.links.portfolio].filter(Boolean).map((l) => (l!.startsWith("http") ? l! : `https://${l}`));

  // Paragraphs: hook+intro together, then why, then evidence, then ask
  const paragraphs: Seg[][] = [[{ text: greet }]];
  if (hook) paragraphs.push([lines.shift()!, lines.shift()!]);
  else paragraphs.push([lines.shift()!]);
  for (const l of lines) paragraphs.push([l]);
  paragraphs.push([{ text: [sign, p.name || me, ...links].join("\n") }]);

  const body = paragraphs.map((para) => para.map((x) => x.text).join(" ")).join("\n\n");

  const subjects = [
    hook?.kind === "school" ? `${school?.canonical} ${student ? "student" : "alum"} → ${s.name}` : null,
    hook?.kind === "company" ? `Fellow ex-${hook.label.replace(/^Both worked at /, "")} → ${s.name}` : null,
    `${capital(ask.replace(/^(a|an)\s/, ""))} at ${s.name}?`,
    rest[0]?.kind === "interest" || hook?.kind === "founder-path" ? `${capital(lowerFirst(role))} who works on what ${s.name} builds` : null,
    `Quick question about ${s.name}`,
  ].filter((x): x is string => Boolean(x));

  return { subject: subjects[0], subjects: subjects.slice(0, 3), body, paragraphs, factsUsed: dedupe(facts), wordCount: body.split(/\s+/).length };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function dedupe<T extends { fact: string }>(xs: T[]): T[] {
  const seen = new Set<string>();
  return xs.filter((x) => (seen.has(x.fact) ? false : (seen.add(x.fact), true)));
}
