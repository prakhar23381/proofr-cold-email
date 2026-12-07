/**
 * Founder email finder + verifier. Runs locally (needs outbound port 25).
 *
 * 1. Candidates: common work-email patterns on the company domain, ordered by how
 *    often they appear at small Indian startups. A pattern confirmed for one founder
 *    is tried first for co-founders at the same domain.
 * 2. DNS MX lookup: no MX means the domain cannot receive mail.
 * 3. SMTP RCPT probe: EHLO, MAIL FROM:<>, RCPT TO:<candidate>, then QUIT.
 *    We NEVER send DATA, so no email is ever delivered.
 * 4. Catch-all detection: probe a random mailbox first. If the server accepts it,
 *    it accepts everything, so RCPT results prove nothing (status "catch-all").
 *
 * Output: data/email-verification.json (merged into the app's data at load time).
 * Usage: pnpm emails:find
 */
import { promises as dns } from "node:dns";
import net from "node:net";
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import type { Startup, EmailStatus } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const startups: Startup[] = JSON.parse(readFileSync(path.join(ROOT, "data/startups.json"), "utf8"));

const HELO = "verify.local";
const PROBE_DELAY_MS = 1200; // be polite to each mail server
const MAX_CANDIDATES = 6;

type Probe = { address: string; code: number | null; reply: string };
type DomainResult = {
  domain: string;
  mx: string[];
  provider: string;
  catchAll: boolean | null;
  smtpReachable: boolean;
  note?: string;
};
type FounderResult = {
  founderId: string;
  startupId: string;
  address: string | null;
  status: EmailStatus;
  confidence: number;
  method: string;
  pattern: string | null;
  tried: Probe[];
  checkedAt: string;
};

const PATTERNS: { id: string; make: (f: string, l: string) => string }[] = [
  { id: "first", make: (f) => f },
  { id: "first.last", make: (f, l) => `${f}.${l}` },
  { id: "firstlast", make: (f, l) => `${f}${l}` },
  { id: "flast", make: (f, l) => `${f[0]}${l}` },
  { id: "f.last", make: (f, l) => `${f[0]}.${l}` },
  { id: "firstl", make: (f, l) => `${f}${l[0]}` },
  { id: "last", make: (_f, l) => l },
  { id: "first_last", make: (f, l) => `${f}_${l}` },
];

const clean = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z]/g, "");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function providerOf(mx: string[]): string {
  const s = mx.join(" ").toLowerCase();
  if (s.includes("google") || s.includes("googlemail")) return "Google Workspace";
  if (s.includes("outlook") || s.includes("protection.outlook")) return "Microsoft 365";
  if (s.includes("zoho")) return "Zoho Mail";
  if (s.includes("pphosted") || s.includes("proofpoint")) return "Proofpoint";
  if (s.includes("mimecast")) return "Mimecast";
  return mx[0] ?? "unknown";
}

/** A minimal SMTP session that can RCPT-check several addresses on one connection. */
class SmtpSession {
  private sock!: net.Socket;
  private buf = "";
  private waiter: ((line: string) => void) | null = null;

  async open(host: string): Promise<void> {
    this.sock = net.connect(25, host);
    this.sock.setTimeout(12000);
    this.sock.on("data", (d) => {
      this.buf += d.toString();
      // a complete reply ends with "NNN <text>\r\n" (space after the code, not a dash)
      const lines = this.buf.split("\r\n");
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {
          const reply = lines.slice(0, i + 1).join("\n");
          this.buf = lines.slice(i + 1).join("\r\n");
          const w = this.waiter;
          this.waiter = null;
          w?.(reply);
          return;
        }
      }
    });
    const ready = new Promise<void>((resolve, reject) => {
      this.sock.once("error", reject);
      this.sock.once("timeout", () => reject(new Error("timeout")));
      this.waiter = (l) => (l.startsWith("220") ? resolve() : reject(new Error(l)));
    });
    await ready;
    await this.cmd(`EHLO ${HELO}`);
    const from = await this.cmd("MAIL FROM:<>");
    if (!from.startsWith("250")) throw new Error(`MAIL FROM rejected: ${from}`);
  }

  cmd(line: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("timeout")), 12000);
      this.waiter = (r) => {
        clearTimeout(t);
        resolve(r);
      };
      this.sock.write(line + "\r\n");
    });
  }

  async rcpt(address: string): Promise<Probe> {
    const reply = await this.cmd(`RCPT TO:<${address}>`);
    return { address, code: Number(reply.slice(0, 3)), reply: reply.split("\n").pop()!.slice(0, 160) };
  }

  close() {
    try {
      this.sock.write("QUIT\r\n");
      this.sock.end();
    } catch {
      /* ignore */
    }
  }
}

async function checkDomain(s: Startup): Promise<{ dom: DomainResult; founders: FounderResult[] }> {
  const now = new Date().toISOString();
  const dom: DomainResult = { domain: s.domain, mx: [], provider: "none", catchAll: null, smtpReachable: false };
  const founders: FounderResult[] = [];

  try {
    const mx = await dns.resolveMx(s.domain);
    dom.mx = mx.sort((a, b) => a.priority - b.priority).map((m) => m.exchange);
    dom.provider = providerOf(dom.mx);
  } catch {
    dom.note = "No MX record: domain cannot receive email";
  }

  const candidatesFor = (first: string, last: string, preferred: string | null) => {
    const order = preferred ? [PATTERNS.find((p) => p.id === preferred)!, ...PATTERNS.filter((p) => p.id !== preferred)] : PATTERNS;
    const seen = new Set<string>();
    const out: { pattern: string; address: string }[] = [];
    for (const p of order) {
      const local = p.make(first, last);
      if (!local || seen.has(local)) continue;
      seen.add(local);
      out.push({ pattern: p.id, address: `${local}@${s.domain}` });
    }
    return out.slice(0, MAX_CANDIDATES);
  };

  if (!dom.mx.length) {
    for (const f of s.founders) {
      founders.push({ founderId: f.id, startupId: s.id, address: null, status: "invalid", confidence: 0, method: "mx-missing", pattern: null, tried: [], checkedAt: now });
    }
    return { dom, founders };
  }

  let session: SmtpSession | null = new SmtpSession();
  try {
    await session.open(dom.mx[0]);
    dom.smtpReachable = true;
    const junk = `zz${randomBytes(5).toString("hex")}@${s.domain}`;
    const junkProbe = await session.rcpt(junk);
    dom.catchAll = junkProbe.code === 250 || junkProbe.code === 251;
    await sleep(PROBE_DELAY_MS);
  } catch (e) {
    dom.note = `SMTP probe unavailable: ${(e as Error).message.slice(0, 120)}`;
    session?.close();
    session = null;
  }

  let learnedPattern: string | null = null;
  for (const f of s.founders) {
    const first = clean(f.firstName);
    const last = clean(f.lastName);
    const cands = candidatesFor(first, last, learnedPattern);
    const tried: Probe[] = [];
    let result: FounderResult | null = null;

    if (session && dom.catchAll === false) {
      for (const c of cands) {
        try {
          const p = await session.rcpt(c.address);
          tried.push(p);
          await sleep(PROBE_DELAY_MS);
          if (p.code === 250 || p.code === 251) {
            learnedPattern = c.pattern;
            result = { founderId: f.id, startupId: s.id, address: c.address, status: "verified", confidence: 0.95, method: "smtp-rcpt-accepted (not catch-all)", pattern: c.pattern, tried, checkedAt: now };
            break;
          }
          if (p.code && p.code >= 400 && p.code < 500) break; // greylisting / rate limit: stop probing this domain
        } catch {
          break;
        }
      }
      if (!result) {
        const tempFail = tried.some((p) => p.code && p.code >= 400 && p.code < 500);
        result = tempFail
          ? { founderId: f.id, startupId: s.id, address: cands[0].address, status: "unverified", confidence: 0.3, method: "smtp-temporary-failure; best pattern guess", pattern: cands[0].pattern, tried, checkedAt: now }
          : { founderId: f.id, startupId: s.id, address: null, status: "invalid", confidence: 0.05, method: `all ${tried.length} pattern candidates rejected by server`, pattern: null, tried, checkedAt: now };
      }
    } else if (session && dom.catchAll) {
      const best = cands[0];
      result = { founderId: f.id, startupId: s.id, address: best.address, status: "catch-all", confidence: learnedPattern ? 0.5 : 0.45, method: "domain accepts all addresses; most common pattern", pattern: best.pattern, tried, checkedAt: now };
    } else {
      const best = cands[0];
      result = { founderId: f.id, startupId: s.id, address: best.address, status: "unverified", confidence: 0.3, method: "MX ok, SMTP probe unavailable; most common pattern", pattern: best.pattern, tried, checkedAt: now };
    }
    founders.push(result);
  }
  session?.close();
  return { dom, founders };
}

async function main() {
  const domains: DomainResult[] = [];
  const founders: FounderResult[] = [];
  const queue = [...startups];
  const workers = Array.from({ length: 5 }, async () => {
    while (queue.length) {
      const s = queue.shift()!;
      const r = await checkDomain(s);
      domains.push(r.dom);
      founders.push(...r.founders);
      const v = r.founders.filter((f) => f.status === "verified").length;
      console.log(`${s.domain.padEnd(18)} ${r.dom.provider.padEnd(18)} catchAll=${String(r.dom.catchAll).padEnd(5)} verified ${v}/${r.founders.length}${r.dom.note ? "  (" + r.dom.note + ")" : ""}`);
    }
  });
  await Promise.all(workers);

  const count = (st: EmailStatus) => founders.filter((f) => f.status === st).length;
  const providers: Record<string, number> = {};
  for (const d of domains) providers[d.provider] = (providers[d.provider] ?? 0) + 1;
  const patterns: Record<string, number> = {};
  for (const f of founders) if (f.status === "verified" && f.pattern) patterns[f.pattern] = (patterns[f.pattern] ?? 0) + 1;

  const stats = {
    startups: startups.length,
    founders: founders.length,
    domainsWithMx: domains.filter((d) => d.mx.length).length,
    smtpReachable: domains.filter((d) => d.smtpReachable).length,
    catchAllDomains: domains.filter((d) => d.catchAll).length,
    verified: count("verified"),
    catchAll: count("catch-all"),
    unverified: count("unverified"),
    invalid: count("invalid"),
    providers,
    verifiedPatterns: patterns,
  };
  domains.sort((a, b) => a.domain.localeCompare(b.domain));
  founders.sort((a, b) => a.founderId.localeCompare(b.founderId));
  writeFileSync(
    path.join(ROOT, "data/email-verification.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), method: "pattern + MX + SMTP RCPT (no DATA) + catch-all detection", stats, domains, founders }, null, 2) + "\n",
  );
  console.log("\n", stats);
}

main();
