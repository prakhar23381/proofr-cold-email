import { describe, expect, it, vi, beforeEach } from "vitest";
import { extractProfile } from "@/lib/cv/extract";
import { rankMatches, scoreFounder } from "@/lib/match/score";
import { composeEmail } from "@/lib/email/compose";
import { STARTUPS } from "@/lib/data";
import type { Startup } from "@/lib/types";

const CV = `Asha Verma
Bengaluru | asha@example.com | github.com/ashav
Backend Engineer | Go, PostgreSQL
Education
Indian Institute of Technology Delhi (IIT Delhi) 2019 – 2023
B.Tech in Computer Science
Experience
Software Engineer Jul 2023 – Present
Zomato – Logistics Platform Bengaluru
– Built real-time order tracking services with WebSockets and Redis.
Projects
Hirely | TypeScript, React, Node.js | GitHub
– Built an applicant tracking dashboard for campus recruiters.
Skills
Languages: Go, Python, TypeScript, SQL`;

describe("CV extraction", () => {
  const p = extractProfile(CV);
  it("finds school, company and role", () => {
    expect(p.name).toBe("Asha Verma");
    expect(p.education[0].canonical).toBe("IIT Delhi");
    expect(p.education[0].degree).toMatch(/B\.Tech/);
    expect(p.companies[0]).toMatchObject({ canonical: "Zomato", role: "Software Engineer" });
  });
  it("only trusts ambiguous skill aliases inside the Skills section", () => {
    expect(p.skills).toEqual(expect.arrayContaining(["Go", "Python", "TypeScript", "Redis", "WebSockets"]));
  });
  it("keeps evidence for interests", () => {
    expect(p.interests).toContain("hiring");
    expect(p.evidence.find((e) => e.topic === "hiring")?.text).toMatch(/applicant tracking/i);
  });
});

describe("matching", () => {
  const p = extractProfile(CV);
  it("explains shared school and company with true reasons", () => {
    const bolna = STARTUPS.find((s) => s.id === "bolna")!;
    const prateek = bolna.founders.find((f) => f.id === "bolna-prateek-sachan")!;
    const m = scoreFounder(p, bolna, prateek);
    expect(m.reasons.map((r) => r.kind)).toEqual(expect.arrayContaining(["school", "company"]));
    expect(m.reasons.find((r) => r.kind === "school")?.label).toBe("Both IIT Delhi");
  });
  it("ranks a founder with shared ground above one without", () => {
    const ranked = rankMatches(p, STARTUPS);
    const idx = (id: string) => ranked.findIndex((r) => r.startupId === id);
    expect(idx("bolna")).toBeLessThan(idx("skyroot"));
  });
});

describe("email composition", () => {
  const p = extractProfile(CV);
  const s = STARTUPS.find((x) => x.id === "bolna") as Startup;
  const f = s.founders[1];
  const d = composeEmail(p, s, f, scoreFounder(p, s, f), "warm");
  it("is short and addressed to the founder", () => {
    expect(d.body.startsWith(`Hi ${f.firstName},`)).toBe(true);
    expect(d.wordCount).toBeLessThan(170);
  });
  it("mentions no company or school that isn't in the facts used", () => {
    const known = ["Zomato", "IIT Delhi", "Bolna", "Asha", "Verma", "Prateek", "Indian", "AI", "Hi", "Thanks", "Would", "Happy", "I'm", "I", "Voice-AI", "Orchestration"];
    const facts = d.factsUsed.map((x) => x.fact).join(" ") + " " + s.oneLiner;
    const caps = d.body.match(/\b[A-Z][A-Za-z.]+/g) ?? [];
    for (const w of caps) if (!known.includes(w) && !facts.includes(w) && !d.body.includes(`https://`)) expect.fail(`unsupported claim: ${w}`);
  });
});

describe("sending safety", () => {
  beforeEach(() => {
    vi.resetModules();
  });
  it("always delivers to TEST_RECIPIENT, never the founder", async () => {
    const sendMail = vi.fn().mockResolvedValue({ messageId: "x" });
    vi.doMock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
    process.env.GMAIL_USER = "me@example.com";
    process.env.GMAIL_APP_PASSWORD = "secret";
    process.env.TEST_RECIPIENT = "me+test@example.com";
    const { sendTestEmail } = await import("@/lib/mail/send");
    const r = await sendTestEmail({ subject: "Hi", body: "Body", wouldGoTo: "pr****@bolna.ai" });
    expect(r.ok).toBe(true);
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "me+test@example.com" }));
    expect(sendMail.mock.calls[0][0].subject).toContain("[TEST → would go to pr****@bolna.ai]");
  });
  it("falls back to a compose link when SMTP is not configured", async () => {
    delete process.env.GMAIL_APP_PASSWORD;
    const { sendTestEmail } = await import("@/lib/mail/send");
    const r = await sendTestEmail({ subject: "Hi", body: "Body", wouldGoTo: "x" });
    expect(r).toMatchObject({ ok: false, mode: "compose" });
  });
});
