"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Background } from "@/components/steps/Background";
import { People } from "@/components/steps/People";
import { Profiles } from "@/components/steps/Profiles";
import { Review } from "@/components/steps/Review";
import { Track } from "@/components/steps/Track";
import { Button, Logo, cx } from "@/components/ui";
import { getStartups } from "@/lib/api";
import { useApp } from "@/lib/store";

const STEPS = [
  { n: 1, title: "Your background" },
  { n: 2, title: "Find people" },
  { n: 3, title: "Profiles" },
  { n: 4, title: "Review & send" },
  { n: 5, title: "Track" },
];

const noopSubscribe = () => () => {};

export default function Home() {
  // true only in the browser, so persisted state never causes a hydration mismatch
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const { step, setStep, profile, shortlist, setStartups, startups, reset } = useApp();

  useEffect(() => {
    if (!useApp.getState().startups.length) getStartups().then((d) => setStartups(d.startups));
  }, [setStartups]);

  const unlocked = (n: number) => n === 1 || n === 5 || (n === 2 && !!profile) || (n >= 3 && !!profile && shortlist.length > 0);
  const next = STEPS.find((s) => s.n === step + 1);
  const blockedReason =
    step === 1 && !profile ? "Add your background first" : step === 2 && shortlist.length === 0 ? "Pick at least one person" : null;

  if (!mounted) return <div className="min-h-dvh" />;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-ink/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <div className="flex shrink-0 items-center gap-2.5">
            <Logo />
            <span className="font-display text-[19px] font-bold">Common Ground</span>
          </div>
          <nav aria-label="Steps" className="scrollbar-thin order-last flex w-full min-w-0 items-center gap-1 overflow-x-auto md:order-none md:w-auto md:flex-1">
            {STEPS.map((s, i) => {
              const done = s.n < step && unlocked(s.n);
              const current = s.n === step;
              return (
                <div key={s.n} className="flex shrink-0 items-center">
                  {i > 0 && <span className={cx("mx-1 h-px w-5", s.n <= step ? "bg-ground/60" : "bg-line")} />}
                  <button
                    onClick={() => unlocked(s.n) && setStep(s.n)}
                    disabled={!unlocked(s.n)}
                    aria-current={current ? "step" : undefined}
                    className={cx(
                      "flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[13px] transition-colors",
                      current ? "bg-raised text-text" : "text-muted hover:text-text",
                      !unlocked(s.n) && "cursor-not-allowed opacity-40 hover:text-muted",
                    )}
                  >
                    <span
                      className={cx(
                        "grid size-6 place-items-center rounded-full border text-[12px] tabular-nums",
                        current ? "border-ground bg-ground text-ink" : done ? "border-ground/60 text-ground" : "border-line",
                      )}
                    >
                      {done ? "✓" : s.n}
                    </span>
                    {s.title}
                  </button>
                </div>
              );
            })}
          </nav>
          <div className="ml-auto shrink-0">
            <Button variant="quiet" size="sm" onClick={() => confirm("Clear your profile, drafts and tracker from this browser?") && reset()}>
              Start over
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 pb-28 pt-8">
        {step === 1 && <Background />}
        {step === 2 && <People />}
        {step === 3 && <Profiles />}
        {step === 4 && <Review />}
        {step === 5 && <Track />}
        {!startups.length && step > 1 && <p className="text-muted">Loading the startup database…</p>}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-3">
          <Button variant="quiet" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}>
            Back
          </Button>
          <p className="hidden text-[13px] text-faint sm:block">
            Test mode: emails only go to your own inbox, never to founders.
          </p>
          {next ? (
            <Button variant="primary" onClick={() => setStep(next.n)} disabled={!!blockedReason} title={blockedReason ?? undefined}>
              {blockedReason ?? `Next: ${next.title}`}
            </Button>
          ) : (
            <span />
          )}
        </div>
      </footer>
    </div>
  );
}
