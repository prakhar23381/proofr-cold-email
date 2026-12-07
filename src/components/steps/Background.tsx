"use client";
import { useRef, useState } from "react";
import { SECTOR_LABELS, TOPICS } from "@/lib/dict";
import { parseCv, parseText } from "@/lib/api";
import { SAMPLE_PROFILE } from "@/lib/sample-profile";
import { useApp } from "@/lib/store";
import type { ProfileFacts, Stage } from "@/lib/types";
import { Button, Chip, Spinner, cx } from "../ui";

const STAGES: { id: Stage; label: string }[] = [
  { id: "seed", label: "Seed" },
  { id: "series-a", label: "Series A" },
  { id: "series-b", label: "Series B" },
  { id: "series-c", label: "Series C" },
  { id: "growth", label: "Growth" },
];

export function Background() {
  const { profile, setProfile, profileSource, startups } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const [drag, setDrag] = useState(false);
  const [revealKey, setRevealKey] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handle(run: () => Promise<ProfileFacts>, source: "cv" | "sample") {
    setBusy(true);
    setError(null);
    try {
      const p = await run();
      setProfile(p, source);
      setRevealKey((k) => k + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const onFile = (f?: File | null) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return setError("That file isn't a PDF. Upload a PDF, or paste your CV as text.");
    handle(() => parseCv(f), "cv");
  };

  const sectors = [...new Set(startups.flatMap((s) => s.sectors))].sort();
  const cities = [...new Set(startups.map((s) => s.city).filter(Boolean) as string[])].sort();

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <section>
        <h1 className="font-display text-[44px] font-bold leading-[1.02] sm:text-[56px]">
          Cold emails built from what you and a founder share.
        </h1>
        <p className="mt-4 max-w-[52ch] text-[16px] text-muted">
          Upload your CV. Common Ground pulls out where you studied, where you worked and what you build, finds founders at Indian startups you have real overlap with, and drafts short emails where every line is true.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            onFile(e.dataTransfer.files[0]);
          }}
          className={cx(
            "mt-8 rounded-2xl border border-dashed p-6 transition-colors",
            drag ? "border-you bg-you/5" : "border-line bg-surface/60",
          )}
        >
          {pasting ? (
            <div className="space-y-3">
              <label htmlFor="cvtext" className="text-sm text-muted">
                Paste your CV as plain text
              </label>
              <textarea
                id="cvtext"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={9}
                className="scrollbar-thin w-full rounded-lg border border-line bg-ink p-3 text-sm outline-none focus:border-ground"
                placeholder={"Your name\nEducation\n…\nExperience\n…"}
              />
              <div className="flex gap-2">
                <Button variant="primary" disabled={busy || text.trim().length < 50} onClick={() => handle(() => parseText(text), "cv")}>
                  {busy ? <Spinner /> : null} Read my CV
                </Button>
                <Button variant="quiet" onClick={() => setPasting(false)}>
                  Upload a PDF instead
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4">
              <div>
                <p className="font-medium">Drop your CV here</p>
                <p className="text-sm text-muted">PDF up to 5 MB. It is read in memory and never stored.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => fileRef.current?.click()} disabled={busy}>
                  {busy ? <Spinner /> : null} {busy ? "Reading your CV" : "Upload CV"}
                </Button>
                <Button onClick={() => handle(async () => SAMPLE_PROFILE, "sample")} disabled={busy}>
                  Use a sample CV
                </Button>
                <Button variant="quiet" onClick={() => setPasting(true)}>
                  Paste text
                </Button>
              </div>
              <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
          )}
          {error && <p className="mt-4 text-sm text-bad">{error}</p>}
        </div>
        {profileSource === "sample" && (
          <p className="mt-3 text-[13px] text-faint">Showing the sample CV (the author&apos;s, with contact details removed).</p>
        )}
      </section>

      <section aria-live="polite">
        {profile ? (
          <Facts key={revealKey} profile={profile} onChange={(p) => setProfile(p, profileSource ?? "cv")} sectors={sectors} cities={cities} />
        ) : (
          <EmptyFacts />
        )}
      </section>
    </div>
  );
}

function EmptyFacts() {
  return (
    <div className="grid h-full min-h-[320px] place-items-center rounded-2xl border border-line/70 p-8 text-center">
      <div className="max-w-[40ch] text-muted">
        <p className="font-display text-xl text-text">Your facts will appear here</p>
        <p className="mt-2 text-sm">Education, companies, skills and what you have built. These are the only things your emails will claim about you.</p>
      </div>
    </div>
  );
}

function Facts({ profile: p, onChange, sectors, cities }: { profile: ProfileFacts; onChange: (p: ProfileFacts) => void; sectors: string[]; cities: string[] }) {
  const [newSkill, setNewSkill] = useState("");
  let i = 0;
  const d = () => ({ animationDelay: `${120 + i++ * 45}ms` });
  const set = (patch: Partial<ProfileFacts>) => onChange({ ...p, ...patch });
  const setPrefs = (patch: Partial<ProfileFacts["prefs"]>) => set({ prefs: { ...p.prefs, ...patch } });
  const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  return (
    <div className="space-y-7">
      <div className="reveal" style={d()}>
        <p className="text-sm text-muted">We found</p>
        <p className="font-display text-3xl font-semibold text-you">{p.name || "Your name"}</p>
        <input
          value={p.headline}
          onChange={(e) => set({ headline: e.target.value })}
          className="mt-1 w-full max-w-md border-b border-transparent bg-transparent text-muted outline-none hover:border-line focus:border-ground"
          aria-label="Headline"
          placeholder="Your headline, e.g. Backend engineer"
        />
      </div>

      <Group title="Education">
        {p.education.length ? (
          p.education.map((e, k) => (
            <Chip key={k} tone="you" className="reveal" style={d()} onRemove={() => set({ education: p.education.filter((_, j) => j !== k) })}>
              {e.canonical}
              {e.year ? `, ${e.year}` : ""}
            </Chip>
          ))
        ) : (
          <Missing>No school found.</Missing>
        )}
      </Group>

      <Group title="Experience">
        {p.companies.length ? (
          p.companies.map((c, k) => (
            <Chip key={k} tone="you" className="reveal" style={d()} onRemove={() => set({ companies: p.companies.filter((_, j) => j !== k) })}>
              {c.canonical}
              {c.role ? <span className="text-you/70">, {c.role}</span> : null}
            </Chip>
          ))
        ) : (
          <Missing>No companies found.</Missing>
        )}
      </Group>

      <Group title="Skills">
        {p.skills.map((s) => (
          <Chip key={s} className="reveal" style={d()} onRemove={() => set({ skills: p.skills.filter((x) => x !== s) })}>
            {s}
          </Chip>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const v = newSkill.trim();
            if (v && !p.skills.includes(v)) set({ skills: [...p.skills, v] });
            setNewSkill("");
          }}
        >
          <input
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Add skill"
            aria-label="Add a skill"
            className="h-[26px] w-28 rounded-md border border-dashed border-line bg-transparent px-2 text-[13px] outline-none focus:border-ground"
          />
        </form>
      </Group>

      <div>
        <h3 className="mb-1 text-sm text-muted">What you&apos;ve built, by topic</h3>
        <p className="mb-3 text-[13px] text-faint">Emails quote these lines, so make sure each one is accurate.</p>
        <ul className="space-y-2">
          {p.evidence.map((ev, k) => (
            <li key={ev.topic} className="reveal grid gap-1 sm:grid-cols-[150px_1fr] sm:items-baseline" style={d()}>
              <span className="text-[13px] text-ground">{TOPICS[ev.topic]?.label ?? ev.topic}</span>
              <div className="flex items-baseline gap-2">
                <span className="text-[13px] text-faint">I</span>
                <input
                  value={ev.text}
                  onChange={(e) => set({ evidence: p.evidence.map((x, j) => (j === k ? { ...x, text: e.target.value } : x)) })}
                  className="w-full border-b border-line/60 bg-transparent pb-0.5 text-[14px] outline-none focus:border-ground"
                  aria-label={`Evidence for ${TOPICS[ev.topic]?.label ?? ev.topic}`}
                />
                <button
                  onClick={() => set({ evidence: p.evidence.filter((_, j) => j !== k), interests: p.interests.filter((t) => t !== ev.topic) })}
                  className="text-faint hover:text-bad"
                  aria-label="Remove this topic"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
          {!p.evidence.length && <Missing>No projects or experience bullets found.</Missing>}
        </ul>
      </div>

      <div className="reveal space-y-5 rounded-2xl border border-line bg-surface p-5" style={d()}>
        <div>
          <label htmlFor="ask" className="text-sm text-muted">
            What are you asking founders for?
          </label>
          <input
            id="ask"
            value={p.prefs.roles[0] ?? ""}
            onChange={(e) => setPrefs({ roles: [e.target.value] })}
            className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2 outline-none focus:border-ground"
            placeholder="Software engineering internship"
          />
        </div>
        <Toggles label="Sectors you care about" options={sectors.map((s) => ({ id: s, label: SECTOR_LABELS[s] ?? s }))} value={p.prefs.sectors} onToggle={(s) => setPrefs({ sectors: toggle(p.prefs.sectors, s) })} />
        <Toggles label="Cities" options={cities.map((c) => ({ id: c, label: c }))} value={p.prefs.cities} onToggle={(c) => setPrefs({ cities: toggle(p.prefs.cities, c) })} />
        <Toggles label="Stage" options={STAGES} value={p.prefs.stages} onToggle={(s) => setPrefs({ stages: toggle(p.prefs.stages, s as Stage) })} />
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm text-muted">{title}</h3>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}
function Missing({ children }: { children: React.ReactNode }) {
  return <span className="text-[13px] text-faint">{children} Add it to your CV or skip it.</span>;
}
function Toggles({ label, options, value, onToggle }: { label: string; options: { id: string; label: string }[]; value: string[]; onToggle: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-muted">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button
              key={o.id}
              onClick={() => onToggle(o.id)}
              aria-pressed={on}
              className={cx(
                "rounded-md border px-2.5 py-1 text-[13px] transition-colors",
                on ? "border-ground bg-ground/15 text-ground" : "border-line text-muted hover:text-text",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
