"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getDraft, sendTest } from "@/lib/api";
import type { Length, Segment, Tone } from "@/lib/email/compose";
import { useLookup } from "@/lib/lookup";
import { STATUS_LABEL, useApp } from "@/lib/store";
import { Button, EmailBadge, Kbd, Spinner, cx } from "../ui";

const FROM_STYLE: Record<NonNullable<Segment["from"]>, { cls: string; label: string }> = {
  shared: { cls: "decoration-ground/80 hover:bg-ground/15", label: "Common ground" },
  you: { cls: "decoration-you/70 hover:bg-you/10", label: "From your CV" },
  startup: { cls: "decoration-founder/60 hover:bg-founder/10", label: "About the startup" },
  founder: { cls: "decoration-founder/60 hover:bg-founder/10", label: "About the founder" },
};

export function Review() {
  const { shortlist, active, setActive, profile, drafts, setDraft, patchDraft, outreach, setStatus } = useApp();
  const { founders } = useLookup();
  const current = active && shortlist.includes(active) ? active : shortlist[0];
  const hit = current ? founders.get(current) : undefined;
  const draft = current ? drafts[current] : undefined;
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = editingId !== null && editingId === current;
  const setEditing = (on: boolean) => setEditingId(on ? (current ?? null) : null);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  const [hover, setHover] = useState<Segment | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const generate = useCallback(
    async (tone: Tone = "warm", length: Length = "standard") => {
      if (!profile || !current) return;
      try {
        const { draft } = await getDraft(profile, current, tone, length);
        setDraft(current, { ...draft, tone, length, edited: false });
      } catch (e) {
        setToast({ text: (e as Error).message, tone: "bad" });
      }
    },
    [profile, current, setDraft],
  );

  useEffect(() => {
    // generate() only sets state after its network request resolves, so this is not a synchronous cascade
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (current && !drafts[current]) generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const regenerate = (tone: Tone, length: Length) => {
    if (draft?.edited && !confirm("Replace your edits with a new draft?")) return;
    setBusy(true);
    generate(tone, length).finally(() => setBusy(false));
  };
  const loading = busy || (!!current && !draft);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const move = useCallback(
    (dir: 1 | -1) => {
      const i = shortlist.indexOf(current ?? "");
      const n = shortlist[(i + dir + shortlist.length) % shortlist.length];
      if (n) setActive(n);
    },
    [shortlist, current, setActive],
  );

  const send = useCallback(async () => {
    if (!current || !draft || sending) return;
    setSending(true);
    try {
      const r = await sendTest(current, draft.subject, draft.body);
      if (r.ok) setToast({ text: `Test email sent to ${r.deliveredTo}. It would have gone to ${r.wouldGoTo}.`, tone: "ok" });
      else {
        window.open(r.composeUrl, "_blank", "noopener");
        setToast({ text: "Opened Gmail with this draft. Send it to yourself to test.", tone: "ok" });
      }
      setStatus(current, "sent", { sentAt: new Date().toISOString(), subject: draft.subject });
    } catch (e) {
      setToast({ text: (e as Error).message, tone: "bad" });
    } finally {
      setSending(false);
    }
  }, [current, draft, sending, setStatus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        send();
        return;
      }
      if (e.key === "Escape" && editing) {
        setEditingId(null);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "j") move(1);
      else if (e.key === "k") move(-1);
      else if (e.key === "e") {
        e.preventDefault();
        setEditingId(current ?? null);
        setTimeout(() => bodyRef.current?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, send, editing, current]);

  if (!hit || !profile) return <p className="text-muted">Pick people in step 2 first.</p>;
  const status = outreach[hit.founder.id]?.status;

  return (
    <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)_260px]">
      <aside>
        <h2 className="mb-3 text-sm text-muted">Queue</h2>
        <ul className="space-y-1">
          {shortlist.map((id) => {
            const h = founders.get(id);
            if (!h) return null;
            const st = outreach[id]?.status;
            return (
              <li key={id}>
                <button onClick={() => setActive(id)} className={cx("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left", id === current ? "bg-raised" : "hover:bg-surface")}>
                  <span className={cx("size-2 shrink-0 rounded-full", st === "sent" || (st && st !== "drafted") ? "bg-ok" : drafts[id] ? "bg-ground" : "bg-line")} aria-hidden />
                  <span className="min-w-0">
                    <span className={cx("block truncate text-sm", id === current && "text-founder")}>{h.founder.name}</span>
                    <span className="block truncate text-[12px] text-muted">{st ? STATUS_LABEL[st] : "Not drafted"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 space-y-1.5 text-[12px] text-muted">
          <p><Kbd>J</Kbd> <Kbd>K</Kbd> next and previous</p>
          <p><Kbd>E</Kbd> edit, <Kbd>Esc</Kbd> done</p>
          <p><Kbd>⌘</Kbd> <Kbd>↵</Kbd> send test</p>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted">To</p>
            <p className="truncate">
              <span className="text-founder">{hit.founder.name}</span>
              <span className="text-muted">, {hit.startup.name}</span>
            </p>
            <EmailBadge email={hit.founder.email} showAddress />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented value={draft?.tone ?? "warm"} options={["warm", "direct", "formal"]} onChange={(t) => regenerate(t as Tone, draft?.length ?? "standard")} />
            <Segmented value={draft?.length ?? "standard"} options={["short", "standard"]} onChange={(l) => regenerate(draft?.tone ?? "warm", l as Length)} />
            <Button variant="primary" size="sm" onClick={send} disabled={sending || !draft}>
              {sending ? <Spinner /> : null} Send test
            </Button>
          </div>
        </div>

        {loading && !draft ? (
          <div className="mt-6 flex items-center gap-2 text-muted"><Spinner /> Writing from your common ground…</div>
        ) : draft ? (
          <>
            <label htmlFor="subject" className="mt-6 block text-sm text-muted">Subject</label>
            <input
              id="subject"
              value={draft.subject}
              onChange={(e) => patchDraft(hit.founder.id, { subject: e.target.value })}
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 outline-none focus:border-ground"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {draft.subjects.filter((s) => s !== draft.subject).map((s) => (
                <button key={s} onClick={() => patchDraft(hit.founder.id, { subject: s })} className="rounded-md border border-dashed border-line px-2 py-0.5 text-[12px] text-muted hover:text-text">
                  Use: {s}
                </button>
              ))}
            </div>

            <div className={cx("relative mt-5 rounded-2xl border bg-[#eef0f7] text-[#1a1f36] shadow-[0_20px_60px_-30px_rgb(0_0_0/0.8)]", editing ? "border-ground" : "border-transparent")}>
              {editing ? (
                <textarea
                  ref={bodyRef}
                  value={draft.body}
                  onChange={(e) => patchDraft(hit.founder.id, { body: e.target.value, edited: true })}
                  onBlur={() => setEditing(false)}
                  rows={18}
                  aria-label="Email body"
                  className="block w-full resize-y rounded-2xl bg-transparent p-6 font-serif text-[16px] leading-[1.7] outline-none"
                />
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => (setEditing(true), setTimeout(() => bodyRef.current?.focus(), 0))}
                  onKeyDown={(e) => e.key === "Enter" && setEditing(true)}
                  className="cursor-text p-6 font-serif text-[16px] leading-[1.7]"
                  aria-label="Email body, click to edit"
                >
                  {draft.edited ? (
                    draft.body.split(/\n{2,}/).map((para, i) => <p key={i} className="mb-4 whitespace-pre-line last:mb-0">{para}</p>)
                  ) : (
                    draft.paragraphs.map((para, i) => (
                      <p key={i} className="mb-4 whitespace-pre-line last:mb-0">
                        {para.map((seg, j) => (
                          <span key={j}>
                            {j > 0 && " "}
                            {seg.from ? (
                              <span
                                onMouseEnter={() => setHover(seg)}
                                onMouseLeave={() => setHover(null)}
                                className={cx("rounded-sm underline decoration-2 underline-offset-[5px] transition-colors", FROM_STYLE[seg.from].cls)}
                              >
                                {seg.text}
                              </span>
                            ) : (
                              seg.text
                            )}
                          </span>
                        ))}
                      </p>
                    ))
                  )}
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-faint">
              <span>{draft.body.split(/\s+/).length} words{draft.edited ? ", edited by you (highlights hidden)" : ", click the email or press E to edit"}</span>
              <button className="hover:text-text" onClick={() => regenerate(draft.tone, draft.length)}>
                Rewrite from facts
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={send} disabled={sending}>
                {sending ? <Spinner /> : null} {status === "sent" ? "Send another test" : "Send test to my inbox"}
              </Button>
              <Button variant="quiet" onClick={() => move(1)}>Skip to next</Button>
              {status === "sent" && <span className="text-sm text-ok">Sent (test)</span>}
            </div>
          </>
        ) : null}

        {toast && (
          <div role="status" className={cx("fixed bottom-20 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-xl border px-4 py-3 text-sm shadow-xl", toast.tone === "ok" ? "border-ok/40 bg-surface text-text" : "border-bad/50 bg-surface text-bad")}>
            {toast.text}
          </div>
        )}
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <h2 className="text-sm text-muted">Where each line comes from</h2>
        <div className="mt-3 min-h-[92px] rounded-xl border border-line bg-surface p-4 text-[14px]">
          {hover?.from ? (
            <>
              <p className={cx("text-[12px]", hover.from === "shared" ? "text-ground" : hover.from === "you" ? "text-you" : "text-founder")}>{FROM_STYLE[hover.from].label}</p>
              <p className="mt-1">{hover.fact}</p>
            </>
          ) : (
            <p className="text-muted">Hover a sentence in the email to see the fact behind it.</p>
          )}
        </div>
        <ul className="mt-4 space-y-2 text-[13px]">
          <li className="flex items-center gap-2"><span className="h-0.5 w-5 bg-ground" />Shared between you and {hit.founder.firstName}</li>
          <li className="flex items-center gap-2"><span className="h-0.5 w-5 bg-you" />From your CV</li>
          <li className="flex items-center gap-2"><span className="h-0.5 w-5 bg-founder" />Public facts about {hit.startup.name}</li>
        </ul>
        {draft && (
          <>
            <h3 className="mt-6 text-sm text-muted">Facts this email relies on</h3>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {draft.factsUsed.map((f) => (
                <li key={f.fact} className="flex gap-2">
                  <span className={cx("mt-1.5 size-1.5 shrink-0 rounded-full", f.from === "shared" ? "bg-ground" : f.from === "you" ? "bg-you" : "bg-founder")} />
                  <span>{f.fact}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}

function Segmented({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" className="flex rounded-lg border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o}
          role="radio"
          aria-checked={o === value}
          onClick={() => o !== value && onChange(o)}
          className={cx("rounded-md px-2.5 py-1 text-[13px] capitalize transition-colors", o === value ? "bg-raised text-text" : "text-muted hover:text-text")}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
