import { NextResponse } from "next/server";
import { FOUNDER_BY_ID, maskEmail } from "@/lib/data";
import { rateLimited, sendTestEmail, testRecipient } from "@/lib/mail/send";

/**
 * POST { founderId, subject, body } -> sends a TEST copy to TEST_RECIPIENT only.
 * Any recipient field in the request is ignored by design.
 */
export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const hit = FOUNDER_BY_ID.get(String(json?.founderId));
  if (!hit) return NextResponse.json({ error: "Unknown founder" }, { status: 404 });
  const subject = String(json?.subject ?? "").slice(0, 200).trim();
  const body = String(json?.body ?? "").slice(0, 5000).trim();
  if (!subject || !body) return NextResponse.json({ error: "Subject and body are required" }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "Too many sends, wait a minute" }, { status: 429 });

  const wouldGoTo = hit.founder.email?.address ? maskEmail(hit.founder.email.address) : `${hit.founder.name} (no email found)`;
  try {
    const result = await sendTestEmail({ subject, body, wouldGoTo });
    return NextResponse.json({ ...result, wouldGoTo, testRecipientConfigured: Boolean(testRecipient()) });
  } catch (e) {
    return NextResponse.json({ error: `Send failed: ${(e as Error).message}` }, { status: 502 });
  }
}
