import { NextResponse } from "next/server";
import { STARTUPS } from "@/lib/data";
import { rankMatches } from "@/lib/match/score";
import { ProfileFacts } from "@/lib/types";

/** POST { profile, perStartup? } -> ranked matches with reasons. */
export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = ProfileFacts.safeParse(json?.profile);
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  const per = Math.min(3, Math.max(1, Number(json?.perStartup) || 1));
  return NextResponse.json({ matches: rankMatches(parsed.data, STARTUPS, { perStartup: per }) });
}
