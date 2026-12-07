import { NextResponse, connection } from "next/server";
import { VERIFICATION_STATS, publicStartups } from "@/lib/data";

/** The startup database with founder emails masked, plus verification stats. */
export async function GET() {
  await connection();
  return NextResponse.json({ startups: publicStartups(), stats: VERIFICATION_STATS });
}
