"use client";
import { useMemo } from "react";
import { useApp } from "./store";
import type { Founder, Startup } from "./types";

export function useLookup() {
  const startups = useApp((s) => s.startups);
  return useMemo(() => {
    const founders = new Map<string, { founder: Founder; startup: Startup }>();
    for (const s of startups) for (const f of s.founders) founders.set(f.id, { founder: f, startup: s });
    return { founders, startups: new Map(startups.map((s) => [s.id, s])) };
  }, [startups]);
}
