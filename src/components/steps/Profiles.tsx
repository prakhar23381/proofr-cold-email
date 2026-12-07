"use client";
import { SECTOR_LABELS } from "@/lib/dict";
import { useLookup } from "@/lib/lookup";
import { useApp } from "@/lib/store";
import type { Founder, Match, ProfileFacts, Startup } from "@/lib/types";
import { Button, Chip, EmailBadge, ScoreMeter, cx } from "../ui";

export function Profiles() {
  const { shortlist, active, setActive, matches, profile, setStep, toggleShortlist } = useApp();
  const { founders } = useLookup();
  const current = active && shortlist.includes(active) ? active : shortlist[0];
  const hit = current ? founders.get(current) : undefined;
  const match = matches.find((m) => m.founderId === current);

  return (
    <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside>
        <h2 className="mb-3 text-sm text-muted">Your picks</h2>
        <ul className="space-y-1">
          {shortlist.map((id) => {
            const h = founders.get(id);
            if (!h) return null;
            return (
              <li key={id}>
                <button
                  onClick={() => setActive(id)}
                  className={cx("w-full rounded-lg px-3 py-2 text-left transition-colors", id === current ? "bg-raised" : "hover:bg-surface")}
                >
                  <span className={cx("block text-sm", id === current ? "text-founder" : "text-text")}>{h.founder.name}</span>
                  <span className="block text-[12px] text-muted">{h.startup.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {hit && profile ? (
        <article className="min-w-0">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-[40px] font-bold leading-none text-founder">{hit.founder.name}</h1>
              <p className="mt-2 text-muted">
                {hit.founder.role} at{" "}
                <a href={hit.startup.website} target="_blank" rel="noreferrer" className="text-text underline decoration-line underline-offset-4 hover:decoration-text">
                  {hit.startup.name}
                </a>
                {hit.startup.city ? `, ${hit.startup.city}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <EmailBadge email={hit.founder.email} showAddress />
                {hit.founder.linkedin && (
                  <a className="text-[13px] text-muted hover:text-text" href={hit.founder.linkedin} target="_blank" rel="noreferrer">
                    LinkedIn profile
                  </a>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {match && <ScoreMeter score={match.score} />}
              <Button variant="quiet" size="sm" onClick={() => toggleShortlist(hit.founder.id)}>
                Remove from picks
              </Button>
              <Button variant="primary" onClick={() => (setActive(hit.founder.id), setStep(4))}>
                Draft email
              </Button>
            </div>
          </header>

          <SharedGround profile={profile} founder={hit.founder} match={match} />

          <div className="mt-10 grid gap-10 md:grid-cols-2">
            <FounderBackground f={hit.founder} />
            <StartupFacts s={hit.startup} />
          </div>

          <Sources founder={hit.founder} startup={hit.startup} />
        </article>
      ) : (
        <p className="text-muted">Pick people in the previous step to see their profiles here.</p>
      )}
    </div>
  );
}

function SharedGround({ profile: p, founder: f, match }: { profile: ProfileFacts; founder: Founder; match?: Match }) {
  const reasons = match?.reasons ?? [];
  const mine = [...new Set([
    ...p.education.map((e) => e.canonical),
    ...p.companies.map((c) => c.canonical),
    ...p.evidence.map((e) => e.source.split(/\s+[–-]\s+/)[0]),
  ])].slice(0, 6);
  const theirs = [...new Set([...f.education.map((e) => e.school), ...f.pastCompanies.map((c) => c.name)])].slice(0, 6);

  return (
    <section aria-label="Shared ground" className="relative mt-8 overflow-hidden rounded-3xl border border-line bg-surface/70 px-5 py-7 md:px-8">
      {/* the overlap motif: you (left) and founder (right) circles meeting behind the middle column */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
        <div className="absolute left-[8%] top-1/2 aspect-square w-[52%] -translate-y-1/2 rounded-full border border-you/25 bg-you/[0.04]" />
        <div className="absolute right-[8%] top-1/2 aspect-square w-[52%] -translate-y-1/2 rounded-full border border-founder/25 bg-founder/[0.04]" />
      </div>
      <div className="relative grid gap-6 md:grid-cols-[1fr_1.3fr_1fr] md:items-center">
        <div>
          <h3 className="text-sm text-you">You</h3>
          <ul className="mt-2 space-y-1 text-[14px] text-text/90">
            {mine.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-ground/40 bg-ink/70 p-5 backdrop-blur-sm">
          <h3 className="font-display text-xl font-semibold text-ground">Common ground</h3>
          {reasons.length ? (
            <ul className="mt-3 space-y-2.5">
              {reasons.map((r) => (
                <li key={r.label} className="flex items-start justify-between gap-3 text-[14px]">
                  <span>{r.label}</span>
                  <span className="shrink-0 tabular-nums text-[12px] text-faint">+{r.weight}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Nothing specific in common yet. The email will lean on the startup itself and your best work, so it stays honest.
            </p>
          )}
        </div>
        <div className="md:text-right">
          <h3 className="text-sm text-founder">{f.firstName}</h3>
          <ul className="mt-2 space-y-1 text-[14px] text-text/90">
            {theirs.length ? theirs.map((x) => <li key={x}>{x}</li>) : <li className="text-faint">Background not public</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

function FounderBackground({ f }: { f: Founder }) {
  return (
    <section>
      <h2 className="font-display text-2xl font-semibold">Background</h2>
      <dl className="mt-4 space-y-4 text-[14px]">
        <div>
          <dt className="text-muted">Education</dt>
          <dd className="mt-1">
            {f.education.length ? f.education.map((e) => <p key={e.school}>{e.school}{e.degree ? `, ${e.degree}` : ""}</p>) : <p className="text-faint">Not found in public sources</p>}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Before {f.role.toLowerCase().includes("founder") ? "founding" : "joining"}</dt>
          <dd className="mt-1 space-y-0.5">
            {f.pastCompanies.length ? f.pastCompanies.map((c) => <p key={c.name}>{c.name}{c.role ? <span className="text-muted">, {c.role}</span> : null}</p>) : <p className="text-faint">Not found in public sources</p>}
          </dd>
        </div>
        {f.highlights.length > 0 && (
          <div>
            <dt className="text-muted">Worth knowing</dt>
            <dd className="mt-1 space-y-1">
              {f.highlights.map((h) => (
                <p key={h}>{h}</p>
              ))}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function StartupFacts({ s }: { s: Startup }) {
  return (
    <section>
      <h2 className="font-display text-2xl font-semibold">{s.name}</h2>
      <p className="mt-3 text-[15px]">{s.oneLiner}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {s.sectors.map((x) => (
          <Chip key={x}>{SECTOR_LABELS[x] ?? x}</Chip>
        ))}
        {s.stage !== "unknown" && <Chip>{s.stage.replace("-", " ")}</Chip>}
        {s.founded && <Chip>Founded {s.founded}</Chip>}
      </div>
      <dl className="mt-4 space-y-3 text-[14px]">
        <div>
          <dt className="text-muted">Why it&apos;s on the list</dt>
          <dd className="mt-0.5">{s.whyWorkHere}</dd>
        </div>
        {s.techStack.length > 0 && (
          <div>
            <dt className="text-muted">Public tech stack</dt>
            <dd className="mt-0.5">{s.techStack.join(", ")}</dd>
          </div>
        )}
        {s.investors.length > 0 && (
          <div>
            <dt className="text-muted">Backed by</dt>
            <dd className="mt-0.5">{s.investors.join(", ")}</dd>
          </div>
        )}
        {s.hiringUrl && (
          <div>
            <dt className="text-muted">Open roles</dt>
            <dd className="mt-0.5">
              <a href={s.hiringUrl} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:decoration-text">
                See jobs page
              </a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function Sources({ founder, startup }: { founder: Founder; startup: Startup }) {
  const urls = [...new Set([...founder.sources, ...startup.sources])];
  return (
    <section className="mt-10 border-t border-line pt-5">
      <h2 className="text-sm text-muted">Sources for every fact on this page</h2>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
        {urls.map((u) => (
          <li key={u}>
            <a href={u} target="_blank" rel="noreferrer" className="text-faint hover:text-text">
              {new URL(u).hostname.replace(/^www\./, "")}
            </a>
          </li>
        ))}
      </ul>
      {founder.email && <p className="mt-3 text-[13px] text-faint">Email: {founder.email.method}{founder.email.mxProvider ? `, mail by ${founder.email.mxProvider}` : ""}.</p>}
    </section>
  );
}
