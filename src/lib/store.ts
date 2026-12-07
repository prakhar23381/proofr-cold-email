"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Draft, Length, Tone } from "./email/compose";
import type { Match, ProfileFacts, Startup } from "./types";

export type Status = "drafted" | "sent" | "replied" | "meeting" | "no-response" | "closed";
export const STATUS_LABEL: Record<Status, string> = {
  drafted: "Drafted",
  sent: "Sent (test)",
  replied: "Replied",
  meeting: "Meeting booked",
  "no-response": "No response",
  closed: "Closed",
};
export const FOLLOW_UP_DAYS = 4;

export type DraftState = Draft & { tone: Tone; length: Length; edited: boolean };
export type OutreachItem = {
  status: Status;
  subject?: string;
  sentAt?: string;
  notes: string;
  events: { at: string; text: string }[];
};

type State = {
  step: number;
  profile: ProfileFacts | null;
  profileSource: "cv" | "sample" | null;
  matches: Match[];
  shortlist: string[];
  active: string | null;
  drafts: Record<string, DraftState>;
  outreach: Record<string, OutreachItem>;
  startups: Startup[]; // not persisted
  setStep: (n: number) => void;
  setProfile: (p: ProfileFacts | null, source?: "cv" | "sample") => void;
  setMatches: (m: Match[]) => void;
  toggleShortlist: (id: string) => void;
  setShortlist: (ids: string[]) => void;
  setActive: (id: string | null) => void;
  setDraft: (id: string, d: DraftState) => void;
  patchDraft: (id: string, d: Partial<DraftState>) => void;
  setStatus: (id: string, s: Status, extra?: Partial<OutreachItem>) => void;
  setNotes: (id: string, notes: string) => void;
  setStartups: (s: Startup[]) => void;
  reset: () => void;
};

const now = () => new Date().toISOString();

export const useApp = create<State>()(
  persist(
    (set) => ({
      step: 1,
      profile: null,
      profileSource: null,
      matches: [],
      shortlist: [],
      active: null,
      drafts: {},
      outreach: {},
      startups: [],
      setStep: (step) => set({ step }),
      setProfile: (profile, source) => set({ profile, profileSource: source ?? null }),
      setMatches: (matches) => set({ matches }),
      toggleShortlist: (id) =>
        set((s) => ({ shortlist: s.shortlist.includes(id) ? s.shortlist.filter((x) => x !== id) : [...s.shortlist, id] })),
      setShortlist: (shortlist) => set({ shortlist }),
      setActive: (active) => set({ active }),
      setDraft: (id, d) =>
        set((s) => ({
          drafts: { ...s.drafts, [id]: d },
          outreach: s.outreach[id]
            ? s.outreach
            : { ...s.outreach, [id]: { status: "drafted", notes: "", events: [{ at: now(), text: "Draft created" }] } },
        })),
      patchDraft: (id, d) => set((s) => ({ drafts: { ...s.drafts, [id]: { ...s.drafts[id], ...d } } })),
      setStatus: (id, status, extra) =>
        set((s) => {
          const prev = s.outreach[id] ?? { status: "drafted" as Status, notes: "", events: [] };
          return {
            outreach: {
              ...s.outreach,
              [id]: { ...prev, ...extra, status, events: [...prev.events, { at: now(), text: STATUS_LABEL[status] }] },
            },
          };
        }),
      setNotes: (id, notes) => set((s) => ({ outreach: { ...s.outreach, [id]: { ...s.outreach[id], notes } } })),
      setStartups: (startups) => set({ startups }),
      reset: () => set({ step: 1, profile: null, profileSource: null, matches: [], shortlist: [], active: null, drafts: {}, outreach: {} }),
    }),
    {
      name: "common-ground-v1",
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      partialize: ({ startups: _s, ...rest }) => rest,
    },
  ),
);

export function followUpDue(item?: OutreachItem): Date | null {
  if (!item?.sentAt || item.status !== "sent") return null;
  return new Date(new Date(item.sentAt).getTime() + FOLLOW_UP_DAYS * 86_400_000);
}
