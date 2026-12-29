"use client";

import { useCallback, useEffect, useState } from "react";
import { JOB_NAMES, JobStatus, PageTitle, card, field, ghost, gold, td, th, useConfirm, useJob, when, type Job } from "../ui";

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

export default function FindShops() {
  const [country, setCountry] = useState("greece");
  const [city, setCity] = useState("");
  const [retryEmpty, setRetryEmpty] = useState(false);
  const [rescore, setRescore] = useState(false);
  const [hunter, setHunter] = useState(false);
  const [history, setHistory] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [past, setPast] = useState<Job | null>(null);
  const { ask, dialog } = useConfirm();

  const loadHistory = useCallback(async (offset = 0) => {
    const res = await fetch(`/api/jobs-list?offset=${offset}&limit=10`).catch(() => null);
    if (!res?.ok) return;
    const d = await res.json();
    setHistory((h) => (offset ? [...h, ...d.jobs] : d.jobs)); setTotal(d.total);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadHistory(); }, [loadHistory]);

  const work = useJob(["find", "discover", "enrich", "score", "validate", "sync"], () => void loadHistory());
  const name = COUNTRIES.find((c) => c.v === country)?.l;
  const run = (type: string, params: Record<string, unknown> = {}) => { setPast(null); void work.start(type, params); };

  async function find() {
    const where = city.trim();
    if (!where) {
      const ok = await ask({ title: `Search all of ${name}?`, text: "This searches every main city. It can take a long time, and Google may charge for it.\n\nTo try it first, type one city.", yes: `Search all of ${name}` });
      if (ok !== "yes") return;
    }
    run("find", { country, city: where });
  }

  async function open(j: Job) {
    const res = await fetch(`/api/jobs/${j.id}`).catch(() => null);
    if (res?.ok) setPast(await res.json());
  }

  const tool = "flex flex-wrap items-center justify-between gap-3 border-t border-line py-3";
  const check = "flex items-center gap-2 text-xs text-muted";

  return (
    <main className="mx-auto max-w-[820px] px-5 py-8 md:px-8">
      {dialog}
      <PageTitle title="Find shops">Search Google for jewellery shops, get their emails and rate how well they match us. No emails are sent from this page.</PageTitle>

      <section className={card}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[180px] flex-1 text-xs text-muted2">Country
            <select value={country} disabled={work.busy} onChange={(e) => setCountry(e.target.value)} className={`${field} mt-1 text-ivory`}>
              {COUNTRIES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
            </select>
          </label>
          <label className="min-w-[180px] flex-1 text-xs text-muted2">City (empty = whole country)
            <input value={city} disabled={work.busy} onChange={(e) => setCity(e.target.value)} placeholder="For example Athens" className={`${field} mt-1 text-ivory`} />
          </label>
          <button className={gold} disabled={work.busy} onClick={find}>{work.busy ? "Working…" : "Find shops"}</button>
        </div>
        <p className="mt-3 text-xs text-muted2">You can leave this page while it works. A city searched in the last 7 days is not searched again.</p>
      </section>
      <JobStatus job={work.job} error={work.error} />

      <details className="mt-8">
        <summary className="cursor-pointer text-sm text-muted hover:text-ivory">Advanced: single steps and history</summary>
        <section className={`${card} mt-3`}>
          <p className="pb-3 text-sm text-muted">&quot;Find shops&quot; already does the first four steps. Use these only to repeat one.</p>
          <div className={tool}><span className="text-sm">Search Google only</span>
            <button className={ghost} disabled={work.busy || !city.trim()} title="Type a city above first" onClick={() => run("discover", { country, city: city.trim() })}>Run</button></div>
          <div className={tool}><div className="text-sm">Find emails on shop websites
              <label className={check}><input type="checkbox" checked={retryEmpty} onChange={(e) => setRetryEmpty(e.target.checked)} />Also try shops where none was found</label></div>
            <button className={ghost} disabled={work.busy} onClick={() => run("enrich", { retryEmpty })}>Run</button></div>
          <div className={tool}><div className="text-sm">Rate shops
              <label className={check}><input type="checkbox" checked={rescore} onChange={(e) => setRescore(e.target.checked)} />Rate every shop again (costs more)</label></div>
            <button className={ghost} disabled={work.busy} onClick={() => run("score", { rescore })}>Run</button></div>
          <div className={tool}><div className="text-sm">Check that emails work
              <label className={check}><input type="checkbox" checked={hunter} onChange={(e) => setHunter(e.target.checked)} />Also check unclear ones with Hunter</label></div>
            <button className={ghost} disabled={work.busy} onClick={() => run("validate", { hunter })}>Run</button></div>
          <div className={tool}><span className="text-sm">Sync Google Sheet</span>
            <button className={ghost} disabled={work.busy} onClick={() => run("sync")}>Run</button></div>
        </section>

        <h2 className="mb-2 mt-6 font-medium">History</h2>
        <table className="w-full text-sm">
          <thead><tr><th className={th}>What</th><th className={th}>When</th><th className={th}>Result</th><th className={th}></th></tr></thead>
          <tbody>
            {history.map((j) => (
              <tr key={j.id}>
                <td className={td}>{JOB_NAMES[j.type] ?? j.type}</td>
                <td className={`${td} text-muted`}>{when(j.created_at)}</td>
                <td className={`${td} ${j.status === "done" ? "text-good" : j.status === "failed" ? "text-bad" : "text-gold"}`}>{j.status === "done" ? "Finished" : j.status === "failed" ? "Problem" : "Working"}</td>
                <td className={`${td} text-right`}><button className="text-gold hover:underline" onClick={() => open(j)}>Details</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {history.length < total && <button className={`${ghost} mt-3`} onClick={() => loadHistory(history.length)}>Show more</button>}
        {past && <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-black/40 p-3 text-xs leading-relaxed text-muted">{past.log?.trim() || "No details."}</pre>}
      </details>
    </main>
  );
}
