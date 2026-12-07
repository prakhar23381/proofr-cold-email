import { COMPANIES, SCHOOLS, SKILLS, TOPICS, aliasRegex, canonicalize, findAll, topicsIn } from "../dict";
import type { ProfileFacts } from "../types";

const SECTION_HEADERS: [RegExp, Section][] = [
  [/^(education|academics|academic background)\b/i, "education"],
  [/^(work experience|experience|professional experience|employment|internships?)\b/i, "experience"],
  [/^(projects|personal projects|selected projects)\b/i, "projects"],
  [/^(skills|technical skills|tech stack|technologies)\b/i, "skills"],
  [/^(leadership|positions of responsibility|activities|extracurriculars?)\b/i, "other"],
  [/^(achievements|awards|certifications?|publications|interests|hobbies)\b/i, "other"],
  [/^(summary|about|profile|objective)\b/i, "summary"],
];
type Section = "header" | "education" | "experience" | "projects" | "skills" | "summary" | "other";

const BULLET = /^\s*[–\-•●▪*·]\s*/;
const DATE_RANGE = /\b((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\s*[–\-—to]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?((19|20)\d{2}|present|current|now)\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(19|20)\d{2}\b/gi;
const DEGREE = /\b(b\.?\s?tech|bachelor|b\.?e\.?|b\.?sc|m\.?tech|master|m\.?s\.?|msc|mba|pgdm|ph\.?d|dual degree|integrated)\b/i;
/** Short aliases that are also ordinary English words: only trusted inside a Skills section. */
const AMBIGUOUS_SKILL_ALIASES = new Set(["go", "ml", "node", "spring", "express", "rust", "java", "sql", "gpt"]);

function splitSections(text: string): Record<Section, string[]> {
  const out: Record<Section, string[]> = { header: [], education: [], experience: [], projects: [], skills: [], summary: [], other: [] };
  let current: Section = "header";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const hit = line.length < 40 ? SECTION_HEADERS.find(([re]) => re.test(line)) : undefined;
    if (hit) {
      current = hit[1];
      continue;
    }
    out[current].push(line);
  }
  return out;
}

const stripDates = (s: string) => s.replace(DATE_RANGE, "").replace(/\s{2,}/g, " ").replace(/[|,–\-\s]+$/, "").trim();

export function extractProfile(text: string): ProfileFacts {
  const sec = splitSections(text);
  const all = text.replace(/\s+/g, " ");
  const headerLines = sec.header.length ? sec.header : text.split(/\r?\n/).slice(0, 6);

  // Name, contact, links
  const name = (headerLines[0] ?? "").replace(/[^\p{L}\s.'-]/gu, "").trim();
  const email = all.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? "";
  const github = all.match(/github\.com\/[\w-]+/i)?.[0];
  const linkedin = all.match(/linkedin\.com\/in\/[\w-]+/i)?.[0];
  const portfolio = all.match(/\bhttps?:\/\/(?!github|www\.linkedin|linkedin)[\w.-]+\.[a-z]{2,}[^\s|]*/i)?.[0];
  const headline =
    headerLines.find((l) => /engineer|developer|designer|scientist|analyst|student|manager|founder/i.test(l) && !l.includes("@"))?.split("|")[0].trim() ?? "";

  // Education: dictionary hits + any line naming a university/institute/college
  const education: ProfileFacts["education"] = [];
  for (const rawLine of sec.education) {
    if (BULLET.test(rawLine)) continue;
    const line = rawLine.replace(/\S+@\S+/g, "");
    const known = findAll(line, SCHOOLS);
    const year = line.match(/((19|20)\d{2})\s*$/)?.[1] ?? line.match(/(19|20)\d{2}\s*[–\-—]\s*((19|20)\d{2})/)?.[2];
    if (known.length) {
      for (const k of known) if (!education.some((e) => e.canonical === k)) education.push({ school: k, canonical: k, year });
    } else if (/\b(university|institute|college|iit|nit|iiit|bits)\b/i.test(line)) {
      const school = stripDates(line);
      education.push({ school, canonical: canonicalize(school, SCHOOLS), year });
    } else if (DEGREE.test(line) && education.length) {
      const last = education[education.length - 1];
      if (!last.degree) last.degree = stripDates(line.split("|")[0]);
    }
  }

  // Companies: dictionary hits on non-bullet lines of the experience section; role = previous header line
  const companies: ProfileFacts["companies"] = [];
  const exp = sec.experience;
  for (let i = 0; i < exp.length; i++) {
    const line = exp[i];
    if (BULLET.test(line)) continue;
    for (const c of findAll(line, COMPANIES)) {
      if (companies.some((x) => x.canonical === c)) continue;
      const prev = exp[i - 1];
      const role = prev && !BULLET.test(prev) && !findAll(prev, COMPANIES).length ? stripDates(prev) : undefined;
      companies.push({ name: c, canonical: c, role });
    }
  }

  // Skills: unambiguous aliases anywhere; ambiguous ones only inside a Skills section
  const skillsText = sec.skills.join(" ");
  const skills = Object.entries(SKILLS)
    .filter(([, aliases]) =>
      aliases.some((a) => (AMBIGUOUS_SKILL_ALIASES.has(a) ? aliasRegex(a).test(skillsText) : aliasRegex(a).test(all))),
    )
    .map(([k]) => k);

  // Projects: non-bullet lines in the projects section with "Name | stack | ..." shape
  const projects: ProfileFacts["projects"] = [];
  const proj = sec.projects;
  for (let i = 0; i < proj.length; i++) {
    const line = proj[i];
    if (BULLET.test(line) || !line.includes("|")) continue;
    const pname = stripDates(line.split("|")[0]).replace(/\s+[–-]\s+.*$/, (m) => m); // keep subtitle like "Trailmark – User Analytics"
    const next = proj[i + 1] && BULLET.test(proj[i + 1]) ? proj[i + 1].replace(BULLET, "") : "";
    const cont = proj[i + 2] && !BULLET.test(proj[i + 2]) && !proj[i + 2].includes("|") ? " " + proj[i + 2] : "";
    const summary = (next + cont).split(/(?<=\.)\s/)[0].trim();
    if (pname) projects.push({ name: pname, summary });
  }

  const interests = topicsIn([...sec.experience, ...sec.projects, ...sec.summary].join(" "));

  // Evidence: for each topic, the first experience bullet or project that mentions it, as a short clause
  const units: { full: string; text: string; source: string }[] = [];
  let currentCompany = "";
  for (let i = 0; i < exp.length; i++) {
    const line = exp[i];
    if (!BULLET.test(line)) {
      const c = findAll(line, COMPANIES)[0];
      if (c) currentCompany = c;
      continue;
    }
    let bullet = line.replace(BULLET, "");
    while (exp[i + 1] && !BULLET.test(exp[i + 1]) && !findAll(exp[i + 1], COMPANIES).length && !DATE_RANGE.test(exp[i + 1])) bullet += " " + exp[++i];
    DATE_RANGE.lastIndex = 0;
    units.push({ full: bullet, text: shortClause(bullet) + (currentCompany ? ` at ${currentCompany}` : ""), source: currentCompany || "experience" });
  }
  for (const p of projects) units.push({ full: `${p.name} ${p.summary}`, text: `${shortClause(p.summary)} (${p.name.split(/\s+[–-]\s+/)[0]})`, source: p.name });
  const evidence: ProfileFacts["evidence"] = [];
  for (const topic of interests) {
    const kws = TOPICS[topic].keywords;
    const hits = (x: { full: string }) => kws.filter((k) => aliasRegex(k).test(x.full)).length;
    const u = units.reduce<(typeof units)[number] | null>((best, x) => (hits(x) > (best ? hits(best) : 0) ? x : best), null);
    if (u) evidence.push({ topic, text: u.text, source: u.source });
  }

  return {
    name,
    email,
    headline,
    education,
    companies,
    skills,
    interests,
    projects,
    links: { github, linkedin, portfolio },
    prefs: { roles: ["Software engineering internship"], sectors: [], cities: [], stages: [] },
    pitch: projects[0] ? `${projects[0].name}: ${projects[0].summary}` : "",
    evidence,
  };
}

/** "Built a real-time platform where X, streaming Y" -> "built a real-time platform" */
function shortClause(s: string): string {
  // "Led engineering on a thesis: an offline-first app that ..." -> keep what was actually built
  const [before, ...after] = s.split(":");
  if (after.length && !/\b(platform|app|tool|service|system|dashboard|pipeline|engine|api|library|website)s?\b/i.test(before)) {
    const what = after.join(":").trim().split(/,|;| from | under | syncing | using /)[0].trim().replace(/\.$/, "");
    return lowerFirst(`${before.trim()}, ${what}`.slice(0, 140));
  }
  let c = s.split(/,|;|:| where | which | that | using | by | with (?=\d)/)[0].trim().replace(/\.$/, "");
  if (c.length > 110) c = c.slice(0, 110).replace(/\s+\S*$/, "");
  return lowerFirst(c);
}
function lowerFirst(c: string) {
  return c.charAt(0).toLowerCase() + c.slice(1);
}
