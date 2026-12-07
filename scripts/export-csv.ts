/** Validates data/startups.json against the schema and writes data/startups.csv (one row per founder). */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { Startup } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const startups = z.array(Startup).parse(JSON.parse(readFileSync(path.join(ROOT, "data/startups.json"), "utf8")));
const ver = JSON.parse(readFileSync(path.join(ROOT, "data/email-verification.json"), "utf8"));
const byId = new Map<string, { address: string | null; status: string; confidence: number }>(ver.founders.map((f: { founderId: string }) => [f.founderId, f]));
const mask = (a: string | null) => (a ? a.replace(/^(.{2})[^@]*/, "$1***") : "");

const head = ["startup", "website", "city", "sectors", "stage", "founder", "role", "education", "past_companies", "email_masked", "email_status", "email_confidence", "sources"];
const rows = startups.flatMap((s) =>
  s.founders.map((f) => {
    const v = byId.get(f.id);
    return [s.name, s.website, s.city ?? "", s.sectors.join("; "), s.stage, f.name, f.role, f.education.map((e) => e.school).join("; "), f.pastCompanies.map((c) => c.name).join("; "), mask(v?.address ?? null), v?.status ?? "", v?.confidence ?? "", [...f.sources, ...s.sources].join(" ")];
  }),
);
const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n") + "\n";
writeFileSync(path.join(ROOT, "data/startups.csv"), csv);
console.log(`OK: ${startups.length} startups, ${rows.length} founders -> data/startups.csv`);
