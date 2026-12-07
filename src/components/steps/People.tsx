"use client";
import { useEffect, useMemo, useState } from "react";
import { SECTOR_LABELS } from "@/lib/dict";
import { getMatches } from "@/lib/api";
import { useLookup } from "@/lib/lookup";
import { useApp } from "@/lib/store";
import { Button, Chip, EmailBadge, ScoreMeter, Spinner, cx } from "../ui";

export function People() {
  const { profile, matches, setMatches, shortlist, toggleShortlist, setShortlist, setActive, setStep } = useApp();
  const { founders } = useLookup();
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [onePerStartup, setOnePerStartup] = useState(true);
  const profileKey = JSON.stringify(profile);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = !!profile && loadedKey !== profileKey;

  useEffect(() => {
    if (!profile) return;
    getMatches(profile)
      .then((m) => (setMatches(m), setError(null)))
      .catch((e) => setError(e.message))
      .finally(() => setLoadedKey(profileKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileKey]);

  const rows = useMemo(() => {
    const seen = new Set<string>();
    return matches.filter((m) => {
      const hit = founders.get(m.founderId);
      if (!hit) return false;
      const { founder: f, startup: s } = hit;
      if (onePerStartup) {
        if (seen.has(s.id)) return false;
        seen.add(s.id);
      }
      if (verifiedOnly && f.email?.status !== "verified") return false;
      if (sector && !s.sectors.includes(sector)) return false;
      if (q && !`${f.name} ${s.name} ${s.oneLiner} ${s.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [matches, founders, onePerStartup, verifiedOnly, sector, q]);

  const sectors = [...new Set([...founders.values()].flatMap((x) => x.startup.sectors))].sort();
  const open = (id: string) => {
    if (!shortlist.includes(id)) toggleShortlist(id);
    setActive(id);
    setStep(3);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold">People worth emailing</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            {founders.size} founders across {new Set([...founders.values()].map((x) => x.startup.id)).size} Indian startups, ranked by how much real common ground you have. Every point in the score comes from a reason you can see.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted">{shortlist.length} picked</span>
          <Button size="sm" onClick={() => setShortlist(rows.slice(0, 5).map((r) => r.founderId))} disabled={!rows.length}>
            Pick top 5
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search founders, startups, topics"
          aria-label="Search"
          className="h-9 w-64 rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-ground"
        />
        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          aria-label="Filter by sector"
          className="h-9 rounded-lg border border-line bg-surface px-2 text-sm outline-none focus:border-ground"
        >
          <option value="">All sectors</option>
          {sectors.map((s) => (
            <option key={s} value={s}>
              {SECTOR_LABELS[s] ?? s}
            </option>
          ))}
        </select>
        <Toggle on={verifiedOnly} onClick={() => setVerifiedOnly(!verifiedOnly)}>
          Verified email only
        </Toggle>
        <Toggle on={onePerStartup} onClick={() => setOnePerStartup(!onePerStartup)}>
          Best founder per startup
        </Toggle>
        {loading && <Spinner />}
      </div>
      {error && <p className="mt-4 text-sm text-bad">{error}</p>}

      <ol className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface/50">
        {rows.map((m, idx) => {
          const { founder: f, startup: s } = founders.get(m.founderId)!;
          const picked = shortlist.includes(m.founderId);
          return (
            <li key={m.founderId} className={cx("grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-4 py-4 transition-colors md:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1.6fr)_auto]", picked && "bg-ground/[0.06]")}>
              <div className="flex items-start gap-3 pt-0.5">
                <input
                  type="checkbox"
                  checked={picked}
                  onChange={() => toggleShortlist(m.founderId)}
                  aria-label={`Pick ${f.name}`}
                  className="mt-1 size-4 accent-[var(--color-ground)]"
                />
                <span className="w-5 pt-0.5 text-right text-[13px] tabular-nums text-faint">{idx + 1}</span>
              </div>
              <div className="min-w-0">
                <button onClick={() => open(m.founderId)} className="text-left font-medium text-founder hover:underline">
                  {f.name}
                </button>
                <p className="truncate text-[13px] text-muted">
                  {f.role}, {s.name}
                  {s.city ? ` (${s.city})` : ""}
                </p>
                <div className="mt-1">
                  <EmailBadge email={f.email} />
                </div>
              </div>
              <div className="col-span-2 flex min-w-0 flex-col gap-1.5 md:col-span-1">
                <p className="line-clamp-1 text-[13px] text-faint">{s.oneLiner}</p>
                <div className="flex flex-wrap gap-1.5">
                  {m.reasons.slice(0, 3).map((r) => (
                    <Chip key={r.label} tone={r.kind === "school" || r.kind === "company" || r.kind === "founder-path" ? "ground" : "neutral"}>
                      {r.label}
                    </Chip>
                  ))}
                  {!m.reasons.length && <span className="text-[13px] text-faint">No shared ground found yet</span>}
                </div>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-3 md:col-span-1 md:flex-col md:items-end">
                <ScoreMeter score={m.score} />
                <Button size="sm" variant="quiet" onClick={() => open(m.founderId)}>
                  View profile
                </Button>
              </div>
            </li>
          );
        })}
        {!rows.length && !loading && <li className="p-8 text-center text-muted">No founders match these filters. Clear a filter to see more.</li>}
      </ol>
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cx("h-9 rounded-lg border px-3 text-sm transition-colors", on ? "border-ground bg-ground/15 text-ground" : "border-line text-muted hover:text-text")}
    >
      {children}
    </button>
  );
}
