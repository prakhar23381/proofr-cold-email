"use client";
import { useState } from "react";
import { useLookup } from "@/lib/lookup";
import { STATUS_LABEL, followUpDue, useApp, type Status } from "@/lib/store";
import { Button, cx } from "../ui";

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");

export function Track() {
  const { outreach, setStatus, setNotes, setActive, setStep } = useApp();
  const { founders } = useLookup();
  const [open, setOpen] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const ids = Object.keys(outreach).filter((id) => founders.has(id));
  const count = (s: Status) => ids.filter((id) => outreach[id].status === s).length;
  const due = ids.filter((id) => {
    const d = followUpDue(outreach[id]);
    return d && d.getTime() <= now;
  });

  const exportCsv = () => {
    const rows = [["Founder", "Startup", "Status", "Subject", "Sent", "Follow-up due", "Notes"]];
    for (const id of ids) {
      const { founder: f, startup: s } = founders.get(id)!;
      const o = outreach[id];
      rows.push([f.name, s.name, STATUS_LABEL[o.status], o.subject ?? "", o.sentAt ?? "", followUpDue(o)?.toISOString() ?? "", o.notes]);
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "common-ground-outreach.csv";
    a.click();
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold">Outreach</h1>
          <p className="mt-2 text-muted">
            {ids.length ? (
              <>
                {count("sent")} sent, {count("replied") + count("meeting")} replied, {count("drafted")} still in drafts.
                {due.length > 0 && <span className="text-warn"> {due.length} need a follow-up.</span>}
              </>
            ) : (
              "Nothing here yet. Drafts and sent emails show up automatically."
            )}
          </p>
        </div>
        <Button size="sm" onClick={exportCsv} disabled={!ids.length}>
          Export CSV
        </Button>
      </div>

      {ids.length > 0 ? (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <thead className="bg-surface text-[13px] text-muted">
              <tr>
                <th className="px-4 py-3 font-normal">Founder</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 font-normal">Sent</th>
                <th className="px-4 py-3 font-normal">Next step</th>
                <th className="px-4 py-3 font-normal">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ids.map((id) => {
                const { founder: f, startup: s } = founders.get(id)!;
                const o = outreach[id];
                const d = followUpDue(o);
                const overdue = d && d.getTime() <= now;
                return (
                  <FragmentRow key={id}>
                    <tr className="align-top">
                      <td className="px-4 py-3">
                        <button className="text-left text-founder hover:underline" onClick={() => (setActive(id), setStep(4))}>
                          {f.name}
                        </button>
                        <p className="text-[12px] text-muted">{s.name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => setStatus(id, e.target.value as Status, e.target.value === "sent" && !o.sentAt ? { sentAt: new Date().toISOString() } : undefined)}
                          aria-label={`Status for ${f.name}`}
                          className="rounded-md border border-line bg-surface px-2 py-1 text-[13px] outline-none focus:border-ground"
                        >
                          {(Object.keys(STATUS_LABEL) as Status[]).map((st) => (
                            <option key={st} value={st}>
                              {STATUS_LABEL[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-muted">{fmt(o.sentAt) || "Not yet"}</td>
                      <td className="px-4 py-3">
                        {o.status === "drafted" && <span className="text-muted">Review and send</span>}
                        {d && <span className={cx(overdue ? "text-warn" : "text-muted")}>{overdue ? "Follow up now" : `Follow up ${fmt(d.toISOString())}`}</span>}
                        {o.status === "replied" && <span className="text-ok">Reply and book a call</span>}
                        {o.status === "meeting" && <span className="text-ok">Prepare for the call</span>}
                        {(o.status === "no-response" || o.status === "closed") && <span className="text-faint">None</span>}
                        <button className="mt-1 block text-[12px] text-faint hover:text-text" onClick={() => setOpen(open === id ? null : id)}>
                          {open === id ? "Hide history" : `History (${o.events.length})`}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          value={o.notes}
                          onChange={(e) => setNotes(id, e.target.value)}
                          placeholder="Add a note"
                          aria-label={`Notes for ${f.name}`}
                          className="w-full border-b border-transparent bg-transparent text-[13px] outline-none placeholder:text-faint hover:border-line focus:border-ground"
                        />
                      </td>
                    </tr>
                    {open === id && (
                      <tr>
                        <td colSpan={5} className="bg-surface/60 px-4 py-3">
                          <ol className="space-y-1 text-[13px]">
                            {o.events.map((ev, i) => (
                              <li key={i} className="flex gap-3">
                                <span className="w-32 shrink-0 tabular-nums text-faint">{new Date(ev.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                                <span>{ev.text}</span>
                              </li>
                            ))}
                          </ol>
                        </td>
                      </tr>
                    )}
                  </FragmentRow>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-line p-10 text-center">
          <p className="text-muted">Draft your first email in step 4 and it will be tracked here.</p>
          <Button className="mt-4" onClick={() => setStep(2)}>Find people</Button>
        </div>
      )}
      <p className="mt-4 text-[13px] text-faint">Sent emails get a follow-up reminder after 4 days without a reply. Everything here is saved in this browser only.</p>
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
