import "server-only";
import nodemailer from "nodemailer";

export type SendResult =
  | { ok: true; mode: "smtp"; messageId: string; deliveredTo: string }
  | { ok: false; mode: "compose"; composeUrl: string; reason: string };

/**
 * SAFETY: the recipient is ALWAYS process.env.TEST_RECIPIENT. The founder's address is
 * only shown (masked) in the subject line so the tester can see who it *would* go to.
 * There is no code path that sends to a founder.
 */
export function testRecipient(): string | null {
  return process.env.TEST_RECIPIENT?.trim() || null;
}

export async function sendTestEmail(opts: { subject: string; body: string; wouldGoTo: string }): Promise<SendResult> {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  const to = testRecipient();
  const subject = `[TEST → would go to ${opts.wouldGoTo}] ${opts.subject}`;
  const body = `${opts.body}\n\n---\nSent by Outreach in test mode. Real founders are never emailed; this copy went only to ${to ?? "you"}.`;

  if (!user || !pass || !to) {
    const params = new URLSearchParams({ view: "cm", fs: "1", su: subject, body });
    return { ok: false, mode: "compose", composeUrl: `https://mail.google.com/mail/?${params}`, reason: "SMTP not configured on this deployment" };
  }

  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  const info = await transport.sendMail({ from: `Outreach (test) <${user}>`, to, subject, text: body });
  return { ok: true, mode: "smtp", messageId: info.messageId, deliveredTo: to };
}

const hits = new Map<string, number[]>();
/** Tiny in-memory limiter: at most `max` sends per minute per key. */
export function rateLimited(key: string, max = 10): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(key, recent);
  return false;
}
