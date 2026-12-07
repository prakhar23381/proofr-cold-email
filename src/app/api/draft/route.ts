import { NextResponse } from "next/server";
import { FOUNDER_BY_ID } from "@/lib/data";
import { composeEmail, type Length, type Tone } from "@/lib/email/compose";
import { scoreFounder } from "@/lib/match/score";
import { ProfileFacts } from "@/lib/types";

/** POST { profile, founderId, tone?, length? } -> { subject, subjects, body, factsUsed } */
export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = ProfileFacts.safeParse(json?.profile);
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile" }, { status: 400 });
  const hit = FOUNDER_BY_ID.get(String(json?.founderId));
  if (!hit) return NextResponse.json({ error: "Unknown founder" }, { status: 404 });
  const tone: Tone = ["warm", "direct", "formal"].includes(json?.tone) ? json.tone : "warm";
  const length: Length = json?.length === "short" ? "short" : "standard";
  const match = scoreFounder(parsed.data, hit.startup, hit.founder);
  return NextResponse.json({ draft: composeEmail(parsed.data, hit.startup, hit.founder, match, tone, length), match });
}
