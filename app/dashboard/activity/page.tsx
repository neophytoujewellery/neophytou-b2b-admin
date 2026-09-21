"use client";

import { useEffect, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
const nf = (n: number) => Number(n ?? 0).toLocaleString("en-US");
const dt = (s?: string) => (s ? new Date(s).toLocaleString() : "—");

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-3 mt-10 text-[0.8rem] font-medium tracking-[0.14em] text-muted2">{children}</h2>
);

const statusColor: Record<string, string> = {
  running: "text-gold", queued: "text-muted", done: "text-good", failed: "text-bad",
};

export default function Activity() {
  const [a, setA] = useState<any>(null);
  const [err, setErr] = useState("");
  const [jobs, setJobs] = useState<any[]>([]);
  const [jobsTotal, setJobsTotal] = useState(0);

  const load = () =>
    fetch("/api/activity")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => { setA(data); setJobs(data.jobs); setJobsTotal(data.jobsTotal); })
      .catch(() => setErr("Could not load activity."));

  const loadMoreJobs = async () => {
    const res = await fetch(`/api/jobs-list?offset=${jobs.length}&limit=10`);
    if (res.ok) { const d = await res.json(); setJobs((j) => [...j, ...d.jobs]); setJobsTotal(d.total); }
  };

  useEffect(() => { load(); }, []);

  if (err) return <div className="p-8 text-bad">{err}</div>;
  if (!a) return <div className="p-8 text-muted">Loading…</div>;

  const funnel = [
    { l: "Discovered", v: a.funnel.discovered },
    { l: "Enriched", v: a.funnel.enriched },
    { l: "Scored", v: a.funnel.scored },
    { l: "Validated", v: a.funnel.validated },
    { l: "Drafted", v: a.funnel.drafted },
    { l: "Approved", v: a.funnel.approved },
    { l: "Sent", v: a.funnel.sent },
  ];

  const events = [
    { l: "Delivered", v: a.events.delivered, c: "text-good" },
    { l: "Opened", v: a.events.opened, c: "text-ice" },
    { l: "Clicked", v: a.events.clicked, c: "text-ice" },
    { l: "Replied", v: a.events.replied, c: "text-good" },
    { l: "Bounced", v: a.events.bounced, c: "text-bad" },
    { l: "Unsubscribed", v: a.events.unsubscribed, c: "text-bad" },
    { l: "Complained", v: a.events.complained, c: "text-bad" },
  ];

  const td = "border-b border-line px-3 py-2.5";
  const th = "border-b border-line px-3 py-2 text-left font-medium text-muted2";

  return (
    <div className="mx-auto max-w-[1000px] px-6 py-8 md:px-10">
      <header className="mb-6 flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-medium">Activity</h1>
        <button onClick={() => { setA(null); load(); }} className="text-sm text-muted2 hover:text-ivory">Refresh</button>
      </header>
      <p className="text-sm text-muted2">Everything the system has done. Updated {dt(a.updatedAt)}.</p>

      {/* Pipeline funnel */}
      <H2>PIPELINE</H2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {funnel.map((s) => (
          <div key={s.l} className="rounded-xl border border-line bg-ink2 p-3">
            <div className="font-display tabular text-xl font-semibold">{nf(s.v)}</div>
            <div className="mt-0.5 text-xs text-muted">{s.l}</div>
          </div>
        ))}
      </div>

      {/* Email events */}
      <H2>EMAIL EVENTS</H2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {events.map((e) => (
          <div key={e.l} className="rounded-xl border border-line bg-ink2 p-3">
            <div className={`font-display tabular text-xl font-semibold ${e.c}`}>{nf(e.v)}</div>
            <div className="mt-0.5 text-xs text-muted">{e.l}</div>
          </div>
        ))}
      </div>

      {/* Jobs */}
      <H2>JOBS — {nf(jobsTotal)} total</H2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr><th className={th}>#</th><th className={th}>Type</th><th className={th}>Status</th><th className={th}>Started</th><th className={th}>Finished</th></tr></thead>
          <tbody>
            {jobs.map((j: any) => (
              <tr key={j.id} className="hover:bg-ivory/[0.02]">
                <td className={`${td} text-muted`}>{j.id}</td>
                <td className={td}>{j.type}</td>
                <td className={`${td} ${statusColor[j.status] ?? "text-muted"}`}>{j.status}</td>
                <td className={`${td} text-muted2`}>{dt(j.created_at)}</td>
                <td className={`${td} text-muted2`}>{dt(j.finished_at)}</td>
              </tr>
            ))}
            {jobs.length === 0 && <tr><td colSpan={5} className="px-3 py-5 text-muted2">No jobs yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {jobs.length < jobsTotal && (
        <button onClick={loadMoreJobs} className="mt-3 rounded-lg border border-line px-4 py-2 text-sm text-muted transition hover:text-ivory">
          Load more ({jobsTotal - jobs.length} more)
        </button>
      )}

      {/* Sent log */}
      <H2>SENT EMAILS</H2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead><tr>
            <th className={th}>Business</th><th className={th}>When</th>
            <th className={th}>Delivered</th><th className={th}>Opened</th><th className={th}>Clicked</th><th className={th}>Replied</th><th className={th}>Bounced</th>
          </tr></thead>
          <tbody>
            {a.sentLog.map((s: any, i: number) => (
              <tr key={i} className="hover:bg-ivory/[0.02]">
                <td className={td}>{s.business_name}<div className="text-[0.75rem] text-muted2">{s.email}</div></td>
                <td className={`${td} text-muted2`}>{dt(s.last_email_at)}</td>
                <td className={td}>{s.delivered ? "✓" : "—"}</td>
                <td className={td}>{s.opened ? "✓" : "—"}</td>
                <td className={td}>{s.clicked ? "✓" : "—"}</td>
                <td className={td}>{s.replied ? "✓" : "—"}</td>
                <td className={td}>{s.bounced ? "✓" : "—"}</td>
              </tr>
            ))}
            {a.sentLog.length === 0 && <tr><td colSpan={7} className="px-3 py-5 text-muted2">No emails sent yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Suppression list */}
      <H2>SUPPRESSION LIST — {nf(a.suppressionTotal)} blocked forever</H2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr><th className={th}>Email</th><th className={th}>Reason</th><th className={th}>Source</th><th className={th}>When</th></tr></thead>
          <tbody>
            {a.suppression.map((s: any, i: number) => (
              <tr key={i} className="hover:bg-ivory/[0.02]">
                <td className={td}>{s.email}</td>
                <td className={`${td} text-bad`}>{s.reason}</td>
                <td className={`${td} text-muted2`}>{s.source}</td>
                <td className={`${td} text-muted2`}>{dt(s.created_at)}</td>
              </tr>
            ))}
            {a.suppression.length === 0 && <tr><td colSpan={4} className="px-3 py-5 text-muted2">Nothing suppressed yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Event log */}
      <H2>EVENT LOG</H2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr><th className={th}>Business</th><th className={th}>Email</th><th className={th}>Last event</th><th className={th}>When</th></tr></thead>
          <tbody>
            {a.eventLog.map((e: any, i: number) => (
              <tr key={i} className="hover:bg-ivory/[0.02]">
                <td className={td}>{e.business_name}</td>
                <td className={`${td} text-muted2`}>{e.email}</td>
                <td className={td}>{e.last_event || "—"}</td>
                <td className={`${td} text-muted2`}>{dt(e.last_event_at)}</td>
              </tr>
            ))}
            {a.eventLog.length === 0 && <tr><td colSpan={4} className="px-3 py-5 text-muted2">No events yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}