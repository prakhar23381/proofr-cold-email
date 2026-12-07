"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { EmailStatus, FounderEmail } from "@/lib/types";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <clipPath id="cg-left">
          <circle cx="12" cy="16" r="9" />
        </clipPath>
      </defs>
      <circle cx="12" cy="16" r="9" fill="none" stroke="var(--color-you)" strokeWidth="2" />
      <circle cx="20" cy="16" r="9" fill="none" stroke="var(--color-founder)" strokeWidth="2" />
      <circle cx="20" cy="16" r="9" fill="var(--color-ground)" clipPath="url(#cg-left)" opacity="0.9" />
    </svg>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "quiet"; size?: "sm" | "md" };
export function Button({ variant = "ghost", size = "md", className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-sm",
        variant === "primary" && "bg-ground text-ink hover:bg-[#c9b5ff]",
        variant === "ghost" && "border border-line bg-surface text-text hover:border-faint",
        variant === "quiet" && "text-muted hover:text-text",
        className,
      )}
    />
  );
}

export function Chip({ children, tone = "neutral", onRemove, className, style }: { children: ReactNode; tone?: "neutral" | "you" | "founder" | "ground"; onRemove?: () => void; className?: string; style?: React.CSSProperties }) {
  const tones = {
    neutral: "border-line bg-raised text-text",
    you: "border-you/40 bg-you/10 text-you",
    founder: "border-founder/40 bg-founder/10 text-founder",
    ground: "border-ground/50 bg-ground/12 text-ground",
  };
  return (
    <span style={style} className={cx("inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[13px] leading-5", tones[tone], className)}>
      <span className="truncate">{children}</span>
      {onRemove && (
        <button onClick={onRemove} className="-mr-0.5 text-current/70 hover:text-current" aria-label={`Remove ${String(children)}`}>
          ×
        </button>
      )}
    </span>
  );
}

const EMAIL_META: Record<EmailStatus, { label: string; cls: string; hint: string }> = {
  verified: { label: "Email verified", cls: "text-ok", hint: "The mail server accepted this address and rejects random ones." },
  likely: { label: "Email likely", cls: "text-ok", hint: "Strong pattern evidence." },
  "catch-all": { label: "Best guess", cls: "text-warn", hint: "This domain accepts every address, so the most common pattern is used." },
  unverified: { label: "Unverified", cls: "text-warn", hint: "The mail server could not be probed." },
  invalid: { label: "No email found", cls: "text-bad", hint: "Every pattern was rejected by the mail server." },
};

export function EmailBadge({ email, showAddress }: { email?: FounderEmail; showAddress?: boolean }) {
  const meta = EMAIL_META[email?.status ?? "invalid"];
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px]" title={meta.hint}>
      <span className={cx("inline-block size-1.5 rounded-full bg-current", meta.cls)} />
      <span className={meta.cls}>{meta.label}</span>
      {showAddress && email?.address && <span className="text-muted">{email.address}</span>}
    </span>
  );
}

export function ScoreMeter({ score }: { score: number }) {
  const pct = Math.max(4, Math.min(100, score));
  return (
    <div className="flex items-center gap-2" aria-label={`Match score ${score} out of 100`}>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-gradient-to-r from-you via-ground to-founder" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-right tabular-nums text-[13px] text-muted">{score}</span>
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-raised px-1.5 py-px text-[11px] text-muted">{children}</kbd>;
}

export function Spinner() {
  return <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
}
