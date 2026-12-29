"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const AUDIENCES = [
  { v: "partners", l: "Approved partners" },
  { v: "contacted", l: "Shops we already emailed" },
  { v: "selected", l: "Shops I marked in Leads" },
];

type Counts = { waiting: Record<string, number>; sent: number };
type Job = { id: string; status: string; log?: string };

export default function Greeting() {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("partners");
  const [batchText, setBatchText] = useState("30");
  const [testTo, setTestTo] = useState("");
  const [counts, setCounts] = useState<Counts | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tested, setTested] = useState("");
  const alive = useRef(true);

  const content = JSON.stringify([name.trim(), subject, body]);

  const loadCounts = useCallback(async (occasion: string) => {
    const res = await fetch(`/api/greeting?occasion=${encodeURIComponent(occasion)}`);
    if (res.ok && alive.current) setCounts(await res.json());
  }, []);

  useEffect(() => {
    alive.current = true;
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setName(d.greeting_name); setSubject(d.greeting_subject); setBody(d.greeting_body); })
      .catch(() => setErr("Could not load the message. Refresh the page."));
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (!name.trim()) return;
    const t = setTimeout(() => void loadCounts(name.trim()), 400);
    return () => clearTimeout(t);
  }, [name, loadCounts]);

  // Save the message, start the job, wait for it to finish.
  async function send(mode: "test" | "live") {
    setErr(""); setJob(null);
    if (mode === "live") {
      const n = Math.min(batch, waiting);
      const who = AUDIENCES.find((a) => a.v === audience)?.l;
      if (!window.confirm(`Send "${subject}" to ${n} real recipient(s) now?\n\nList: ${who}\n\nThis cannot be undone.`)) return;
    }
    setBusy(true);
    try {
      const post = (url: string, data: unknown) =>
        fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

      const saved = await post("/api/settings", { greeting_name: name.trim(), greeting_subject: subject, greeting_body: body });
      if (!saved.ok) throw new Error("Could not save the message.");

      const res = await post("/api/jobs", { type: "greeting", params: { mode, audience, limit: batch, to: testTo.trim() } });
      const started = await res.json();
      if (!res.ok) throw new Error(started.error || "Could not start sending.");

      let current: Job = { id: String(started.id), status: "running" };
      setJob(current);
      while (alive.current && current.status !== "done" && current.status !== "failed") {
        await new Promise((r) => setTimeout(r, 2000));
        const p = await fetch(`/api/jobs/${current.id}`);
        if (p.ok) { current = await p.json(); setJob(current); }
      }
      if (mode === "test" && current.status === "done") setTested(content);
      await loadCounts(name.trim());
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const batch = Math.max(0, parseInt(batchText, 10) || 0);
  const waiting = counts?.waiting[audience] ?? 0;
  const ready = Boolean(name.trim() && subject.trim() && body.trim());
  const isTested = tested === content;

  const field = "w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-gold";
  const card = "mb-4 rounded-2xl border border-line bg-ink2 p-5";
  const gold = "rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40";

  return (
    <div className="mx-auto max-w-[760px] px-6 py-8 md:px-10">
      <h1 className="mb-6 font-display text-3xl font-medium">Greeting</h1>
      {err && <div role="alert" className="mb-4 rounded-lg border border-bad/40 bg-bad/10 px-4 py-2 text-sm text-bad">{err}</div>}

      <section className={card}>
        <h2 className="mb-3 font-medium">1. Write the message</h2>
        <label className="mb-1 block text-xs text-muted" htmlFor="g-name">Occasion (each address gets one email per occasion)</label>
        <input id="g-name" className={`${field} mb-3`} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
        <label className="mb-1 block text-xs text-muted" htmlFor="g-subject">Subject</label>
        <input id="g-subject" className={`${field} mb-3`} value={subject} disabled={busy} onChange={(e) => setSubject(e.target.value)} />
        <label className="mb-1 block text-xs text-muted" htmlFor="g-body">Message</label>
        <textarea id="g-body" className={`${field} h-64 resize-y leading-relaxed`} value={body} disabled={busy} onChange={(e) => setBody(e.target.value)} />
        <p className="mt-2 text-xs text-muted2">An unsubscribe link is added automatically.</p>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-medium">2. Send yourself a test</h2>
        <div className="flex flex-wrap gap-2">
          <input type="email" aria-label="Your email" placeholder="Your email" className={`${field} min-w-[200px] flex-1`} value={testTo} disabled={busy} onChange={(e) => setTestTo(e.target.value)} />
          <button className={gold} disabled={busy || !ready || !testTo.trim()} onClick={() => send("test")}>Send test</button>
        </div>
        {isTested && <p className="mt-2 text-sm text-good">Test sent. Check your inbox and spam folder.</p>}
      </section>

      <section className={card}>
        <h2 className="mb-3 font-medium">3. Send to shops</h2>
        <div className="mb-3 flex flex-wrap gap-2">
          <select aria-label="Who gets it" className={`${field} min-w-[220px] flex-1`} value={audience} disabled={busy} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((a) => <option key={a.v} value={a.v}>{a.l} ({counts?.waiting[a.v] ?? "…"})</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-muted">
            How many now
            <input type="number" min={1} step={1} inputMode="numeric" className={`${field} max-w-[110px]`} value={batchText} disabled={busy}
              onChange={(e) => setBatchText(e.target.value.replace(/\D/g, ""))} />
          </label>
        </div>
        <p className="mb-3 text-sm text-muted">
          <span className="font-semibold text-ivory">{waiting}</span> waiting · <span className="font-semibold text-ivory">{counts?.sent ?? 0}</span> already sent for this occasion
        </p>
        <button className={gold} disabled={busy || !ready || !isTested || waiting === 0 || batch === 0} onClick={() => send("live")}>
          {busy ? "Working…" : `Send to ${Math.min(batch, waiting)} now`}
        </button>
        {!isTested && <p className="mt-2 text-xs text-muted2">Send a test of this message first.</p>}
      </section>

      {job && (
        <section aria-live="polite">
          <div className={`mb-2 text-sm ${job.status === "done" ? "text-good" : job.status === "failed" ? "text-bad" : "text-gold"}`}>
            {job.status === "done" ? "Finished" : job.status === "failed" ? "Finished with a problem. See below" : "Sending…"}
          </div>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-black/40 p-4 text-xs leading-relaxed text-muted">{job.log || "Starting…"}</pre>
        </section>
      )}
    </div>
  );
}
