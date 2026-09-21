"use client";

import { useEffect, useRef, useState, useCallback } from "react";

const COUNTRIES: { v: string; l: string }[] = [
  { v: "greece", l: "Greece" }, { v: "cyprus", l: "Cyprus" }, { v: "italy", l: "Italy" },
  { v: "france", l: "France" }, { v: "spain", l: "Spain" }, { v: "portugal", l: "Portugal" },
  { v: "germany", l: "Germany" }, { v: "austria", l: "Austria" }, { v: "switzerland", l: "Switzerland" },
  { v: "netherlands", l: "Netherlands" }, { v: "belgium", l: "Belgium" }, { v: "luxembourg", l: "Luxembourg" },
  { v: "ireland", l: "Ireland" }, { v: "unitedkingdom", l: "United Kingdom" }, { v: "denmark", l: "Denmark" },
  { v: "sweden", l: "Sweden" }, { v: "norway", l: "Norway" }, { v: "finland", l: "Finland" },
  { v: "poland", l: "Poland" }, { v: "czechia", l: "Czechia" }, { v: "slovakia", l: "Slovakia" },
  { v: "hungary", l: "Hungary" }, { v: "romania", l: "Romania" }, { v: "bulgaria", l: "Bulgaria" },
  { v: "croatia", l: "Croatia" }, { v: "slovenia", l: "Slovenia" }, { v: "serbia", l: "Serbia" },
  { v: "estonia", l: "Estonia" }, { v: "latvia", l: "Latvia" }, { v: "lithuania", l: "Lithuania" },
  { v: "malta", l: "Malta" },
];

type Job = { id: string; type: string; status: string; exit_code?: number; log?: string; created_at?: string };

const statusColor: Record<string, string> = {
  running: "text-gold",
  done: "text-good",
  failed: "text-bad",
  queued: "text-muted",
};

export default function Controls() {
  const [running, setRunning] = useState<Job | null>(null);
  const [recent, setRecent] = useState<Job[]>([]);
  const [jobsTotal, setJobsTotal] = useState(0);
  const [err, setErr] = useState("");

  // per-control options
  const [country, setCountry] = useState("greece");
  const [city, setCity] = useState("");
  const [retryEmpty, setRetryEmpty] = useState(false);
  const [rescore, setRescore] = useState(false);
  const [hunter, setHunter] = useState(false);
  const [sendMode, setSendMode] = useState("dry");
  const [draftLimit, setDraftLimit] = useState("0"); // "0" = all
  const [followMode, setFollowMode] = useState("dry");
  const [followLimit, setFollowLimit] = useState("0");

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const logRef = useRef<HTMLPreElement | null>(null);

  const loadRecent = useCallback(async () => {
    const res = await fetch("/api/jobs-list?offset=0&limit=10");
    if (res.ok) { const d = await res.json(); setRecent(d.jobs); setJobsTotal(d.total); }
  }, []);

  const loadMoreRecent = async () => {
    const res = await fetch(`/api/jobs-list?offset=${recent.length}&limit=10`);
    if (res.ok) { const d = await res.json(); setRecent((r) => [...r, ...d.jobs]); setJobsTotal(d.total); }
  };

  useEffect(() => {
    const timeout = setTimeout(() => { void loadRecent(); }, 0);
    return () => {
      clearTimeout(timeout);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [loadRecent]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [running?.log]);

  function poll(id: string) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const res = await fetch(`/api/jobs/${id}`);
      if (!res.ok) return;
      const job: Job = await res.json();
      setRunning(job);
      if (job.status === "done" || job.status === "failed") {
        if (pollRef.current) clearInterval(pollRef.current);
        loadRecent();
      }
    }, 2000);
  }

  async function run(type: string, params: Record<string, unknown> = {}) {
    setErr("");
    if (type === "send" && params.mode === "live") {
      const ok = window.confirm(
        "LIVE send — this emails REAL retailers who are eligible and selected. Continue?"
      );
      if (!ok) return;
    }
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, params }),
    });
    const data = await res.json();
    if (!res.ok) { setErr(data.error || "Could not start the job."); return; }
    setRunning({ id: data.id, type, status: "running", log: "" });
    poll(String(data.id));
  }

  const busy = running?.status === "running" || running?.status === "queued";

  const card = "rounded-2xl border border-line bg-ink2 p-5";
  const btn =
    "rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40";
  const opt = "rounded-lg border border-line bg-ink3 px-3 py-2 text-sm outline-none focus:border-gold";

  return (
    <div className="mx-auto max-w-[980px] px-6 py-8 md:px-10">
      <header className="mb-8 flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-medium">Controls</h1>
        <a href="/dashboard" className="text-sm text-muted2 hover:text-ivory">← Back to dashboard</a>
      </header>

      <p className="mb-6 text-sm text-muted">
        Run the pipeline. One job runs at a time; watch its live log below.
      </p>

      {err && <div className="mb-4 rounded-lg border border-bad/40 bg-bad/10 px-4 py-2 text-sm text-bad">{err}</div>}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Discover */}
        <div className={card}>
          <div className="mb-1 font-medium">Discover</div>
          <div className="mb-3 text-sm text-muted">Find jewellery retailers. Leave city blank for the whole country, or type one city to test first.</div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={country} onChange={(e) => setCountry(e.target.value)} className={opt}>
              {COUNTRIES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
            </select>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (optional)"
              className={`${opt} min-w-[130px] flex-1`}
            />
            <button disabled={busy} className={btn} onClick={() => run("discover", { country, city })}>Run</button>
          </div>
        </div>

        {/* Enrich */}
        <div className={card}>
          <div className="mb-1 font-medium">Enrich</div>
          <div className="mb-3 text-sm text-muted">Visit websites, find email + Instagram.</div>
          <label className="mb-3 flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={retryEmpty} onChange={(e) => setRetryEmpty(e.target.checked)} />
            Retry leads that still have no email
          </label>
          <button disabled={busy} className={btn} onClick={() => run("enrich", { retryEmpty })}>Run</button>
        </div>

        {/* Score */}
        <div className={card}>
          <div className="mb-1 font-medium">Score</div>
          <div className="mb-3 text-sm text-muted">AI fit score (high-end vs noise).</div>
          <label className="mb-3 flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={rescore} onChange={(e) => setRescore(e.target.checked)} />
            Re-score everything (not just new)
          </label>
          <button disabled={busy} className={btn} onClick={() => run("score", { rescore })}>Run</button>
        </div>

        {/* Validate */}
        <div className={card}>
          <div className="mb-1 font-medium">Validate emails</div>
          <div className="mb-3 text-sm text-muted">Syntax + MX check (free).</div>
          <label className="mb-3 flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={hunter} onChange={(e) => setHunter(e.target.checked)} />
            Also deep-verify unknowns with Hunter
          </label>
          <button disabled={busy} className={btn} onClick={() => run("validate", { hunter })}>Run</button>
        </div>

        {/* Sync */}
        <div className={card}>
          <div className="mb-1 font-medium">Sync Google Sheet</div>
          <div className="mb-3 text-sm text-muted">Pull staff edits, push fresh data.</div>
          <button disabled={busy} className={btn} onClick={() => run("sync")}>Run</button>
        </div>

        {/* Generate drafts */}
        <div className={card}>
          <div className="mb-1 font-medium">Generate drafts</div>
          <div className="mb-3 text-sm text-muted">AI writes a personalised email for each selected lead. Each draft is one AI call — start small to test.</div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={draftLimit} onChange={(e) => setDraftLimit(e.target.value)} className={opt}>
              <option value="5">First 5</option>
              <option value="10">First 10</option>
              <option value="25">First 25</option>
              <option value="50">First 50</option>
              <option value="0">All selected</option>
            </select>
            <button disabled={busy} className={btn} onClick={() => run("draft", { limit: Number(draftLimit) })}>Run</button>
            <a href="/dashboard/review" className="rounded-lg border border-line px-4 py-2 text-sm text-ivory transition hover:border-gold">Review &amp; approve →</a>
          </div>
        </div>

        {/* Send */}
        <div className={`${card} border-gold/25`}>
          <div className="mb-1 font-medium">Send</div>
          <div className="mb-3 text-sm text-muted">Email the selected + eligible leads.</div>
          <div className="flex items-center gap-2">
            <select value={sendMode} onChange={(e) => setSendMode(e.target.value)} className={opt}>
              <option value="dry">Dry-run (nothing sent)</option>
              <option value="test">Test (to your test inbox)</option>
              <option value="live">Live (to real retailers)</option>
            </select>
            <button disabled={busy} className={btn} onClick={() => run("send", { mode: sendMode })}>Run</button>
          </div>
          {sendMode === "live" && (
            <div className="mt-2 text-xs text-bad">Live sends to real retailers. Make sure email auth (SPF) is set first.</div>
          )}
        </div>

        {/* Follow-up */}
        <div className={`${card} border-gold/25`}>
          <div className="mb-1 font-medium">Send follow-up</div>
          <div className="mb-3 text-sm text-muted">Emails retailers who got the first email but didn’t reply. Skips anyone who unsubscribed, bounced or replied. Edit the message & rules in Settings.</div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={followMode} onChange={(e) => setFollowMode(e.target.value)} className={opt}>
              <option value="dry">Dry-run (nothing sent)</option>
              <option value="test">Test (to your test inbox)</option>
              <option value="live">Live (to non-repliers)</option>
            </select>
            <select value={followLimit} onChange={(e) => setFollowLimit(e.target.value)} className={opt}>
              <option value="0">All due</option>
              <option value="5">First 5</option>
              <option value="10">First 10</option>
              <option value="25">First 25</option>
            </select>
            <button disabled={busy} className={btn} onClick={() => run("followup", { mode: followMode, limit: Number(followLimit) })}>Run</button>
          </div>
          {followMode === "live" && (
            <div className="mt-2 text-xs text-bad">Live follow-ups go to real retailers. Make sure email auth (SPF) is set first.</div>
          )}
        </div>
      </div>

      {/* Live log */}
      <h2 className="mb-3 mt-9 text-[0.8rem] font-medium tracking-[0.14em] text-muted2">LIVE LOG</h2>
      {running ? (
        <>
          <div className="mb-2 text-sm">
            Job #{running.id} · {running.type} ·{" "}
            <span className={statusColor[running.status] ?? "text-muted"}>{running.status}</span>
            {running.status === "running" && <span className="text-muted2"> — refreshing…</span>}
          </div>
          <pre
            ref={logRef}
            className="h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-black/40 p-4 text-xs leading-relaxed text-muted"
          >
            {running.log || "Starting…"}
          </pre>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-line bg-ink2 p-5 text-sm text-muted">
          No job running. Pick a control above and press Run.
        </div>
      )}

      {/* Recent */}
      <h2 className="mb-3 mt-9 text-[0.8rem] font-medium tracking-[0.14em] text-muted2">RECENT JOBS</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-muted2">
            <th className="border-b border-line px-3 py-2 text-left font-medium">#</th>
            <th className="border-b border-line px-3 py-2 text-left font-medium">Type</th>
            <th className="border-b border-line px-3 py-2 text-left font-medium">Status</th>
            <th className="border-b border-line px-3 py-2 text-left font-medium">When</th>
          </tr>
        </thead>
        <tbody>
          {recent.map((j) => (
            <tr key={j.id} className="cursor-pointer hover:bg-ivory/[0.02]" onClick={() => { setRunning(j); if (j.status === "running") poll(j.id); else fetch(`/api/jobs/${j.id}`).then((r) => r.json()).then(setRunning); }}>
              <td className="border-b border-line px-3 py-2.5 text-muted">{j.id}</td>
              <td className="border-b border-line px-3 py-2.5">{j.type}</td>
              <td className={`border-b border-line px-3 py-2.5 ${statusColor[j.status] ?? "text-muted"}`}>{j.status}</td>
              <td className="border-b border-line px-3 py-2.5 text-muted2">{j.created_at ? new Date(j.created_at).toLocaleString() : ""}</td>
            </tr>
          ))}
          {recent.length === 0 && (
            <tr><td colSpan={4} className="px-3 py-5 text-muted2">No jobs yet.</td></tr>
          )}
        </tbody>
      </table>
      {recent.length < jobsTotal && (
        <button onClick={loadMoreRecent} className="mt-3 rounded-lg border border-line px-4 py-2 text-sm text-muted transition hover:text-ivory">
          Load more ({jobsTotal - recent.length} more)
        </button>
      )}
    </div>
  );
}