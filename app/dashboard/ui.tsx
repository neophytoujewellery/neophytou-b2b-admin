"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ---- shared styles ----
export const gold = "rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40";
export const ghost = "rounded-lg border border-line px-4 py-2 text-sm text-ivory transition hover:border-gold disabled:opacity-40";
export const danger = "rounded-lg border border-bad/40 px-4 py-2 text-sm text-bad transition hover:bg-bad/10 disabled:opacity-40";
export const field = "w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-gold";
export const card = "rounded-2xl border border-line bg-ink2 p-5";
export const th = "border-b border-line px-3 py-2 text-left font-medium text-muted2";
export const td = "border-b border-line px-3 py-2.5";

export const nf = (n: unknown) => Number(n ?? 0).toLocaleString("en-US");
export const when = (s?: string | null) =>
  s ? new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
export const plural = (n: number, one: string, many = `${one}s`) => `${nf(n)} ${n === 1 ? one : many}`;

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-3xl font-medium">{title}</h1>
      {children && <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted">{children}</p>}
    </header>
  );
}

export function Notice({ tone, children }: { tone: "good" | "bad"; children: React.ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"}
      className={`mb-4 rounded-lg border px-4 py-2.5 text-sm ${tone === "bad" ? "border-bad/40 bg-bad/10 text-bad" : "border-good/40 bg-good/10 text-good"}`}>
      {children}
    </div>
  );
}

/** Whole-number box that can be emptied while typing. */
export function NumberBox({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {label}
      <input inputMode="numeric" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        className={`${field} max-w-[90px]`} />
    </label>
  );
}

export const post = (url: string, data: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

// ---- confirmation dialog ----
type Ask = { title: string; text: string; yes: string; other?: string; bad?: boolean };

/** `await ask({...})` resolves to "yes", "other" or null (cancelled). */
export function useConfirm() {
  const ref = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((v: "yes" | "other" | null) => void) | null>(null);
  const [q, setQ] = useState<Ask | null>(null);

  const ask = (next: Ask) =>
    new Promise<"yes" | "other" | null>((resolve) => { resolver.current = resolve; setQ(next); ref.current?.showModal(); });
  const answer = (v: "yes" | "other" | null) => { resolver.current?.(v); resolver.current = null; ref.current?.close(); };

  const dialog = (
    <dialog ref={ref} onClose={() => answer(null)} aria-labelledby="confirm-title"
      className="m-auto w-[min(92vw,460px)] rounded-2xl border border-line bg-ink2 p-6 text-ivory backdrop:bg-black/60">
      <h2 id="confirm-title" className="font-display text-xl">{q?.title}</h2>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{q?.text}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className={ghost} onClick={() => answer(null)}>Cancel</button>
        {q?.other && <button className={ghost} onClick={() => answer("other")}>{q.other}</button>}
        <button className={q?.bad ? danger : gold} onClick={() => answer("yes")}>{q?.yes}</button>
      </div>
    </dialog>
  );
  return { ask, dialog };
}

// ---- background work ----
export type Job = { id: string; type: string; status: string; log?: string; created_at?: string };
export const JOB_NAMES: Record<string, string> = {
  find: "Find shops", discover: "Search Google", enrich: "Find emails", score: "Rate shops", validate: "Check emails",
  sync: "Sync Google Sheet", draft: "Write emails", send: "Send emails", followup: "Send reminders", greeting: "Send greeting",
};
const finished = (j: Job) => j.status === "done" || j.status === "failed";

/** Starts work on the server and follows it. Picks up work of these types that is still running after a page change. */
export function useJob(types: string[], onFinish?: (job: Job) => void) {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const alive = useRef(true);
  const finish = useRef(onFinish);
  useEffect(() => { finish.current = onFinish; });

  const follow = useCallback(async (first: Job) => {
    let current = first;
    setJob(current);
    while (alive.current && !finished(current)) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await fetch(`/api/jobs/${current.id}`);
        if (res.ok) { current = await res.json(); if (alive.current) setJob(current); }
      } catch { /* connection blip: keep checking */ }
    }
    if (alive.current) finish.current?.(current);
    return current;
  }, []);

  const typeKey = types.join();
  useEffect(() => {
    alive.current = true;
    fetch("/api/jobs-list?offset=0&limit=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const last: Job | undefined = d?.jobs?.[0];
        if (alive.current && last && !finished(last) && typeKey.split(",").includes(last.type)) void follow(last);
      })
      .catch(() => {});
    return () => { alive.current = false; };
  }, [follow, typeKey]);

  async function start(type: string, params: Record<string, unknown> = {}): Promise<Job | null> {
    setError(""); setJob(null); setStarting(true);
    try {
      const res = await post("/api/jobs", { type, params });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 409 ? "Something else is still running. Please wait for it to finish, then try again."
          : res.status >= 502 ? "The server is not answering. Please wait a minute, then try again."
          : data.error || "This could not be started. Please try again.");
        return null;
      }
      return await follow({ id: String(data.id), type, status: "running" });
    } catch {
      setError("No connection. Check your internet, then try again.");
      return null;
    } finally {
      setStarting(false);
    }
  }

  return { job, error, start, busy: starting || Boolean(job && !finished(job)) };
}

export function JobStatus({ job, error }: { job: Job | null; error: string }) {
  if (error) return <div className="mt-4"><Notice tone="bad">{error}</Notice></div>;
  if (!job) return null;
  const name = JOB_NAMES[job.type] ?? job.type;
  const state =
    job.status === "done" ? { c: "text-good", t: `${name}: finished` }
    : job.status === "failed" ? { c: "text-bad", t: `${name}: finished with a problem. Open the details to see it.` }
    : { c: "text-gold", t: `${name}: working…` };
  return (
    <div className="mt-4 rounded-xl border border-line bg-ink2 px-4 py-3">
      <div role="status" className={`text-sm font-medium ${state.c}`}>{state.t}</div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted2 hover:text-ivory">Details</summary>
        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 text-xs leading-relaxed text-muted">{job.log?.trim() || "Starting…"}</pre>
      </details>
    </div>
  );
}
