"use client";

import { useCallback, useEffect, useState } from "react";
import { JobStatus, Notice, NumberBox, PageTitle, card as box, field, gold, plural, post, useConfirm, useJob } from "../ui";

const AUDIENCES = [
  { v: "partners", l: "Approved partners" },
  { v: "contacted", l: "Shops we already emailed" },
  { v: "selected", l: "My saved list (Choose shops)" },
];

const card = `${box} mb-4`;

type Counts = { waiting: Record<string, number>; sent: number };

export default function Greeting() {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("partners");
  const [batchText, setBatchText] = useState("30");
  const [previewTo, setPreviewTo] = useState("");
  const [counts, setCounts] = useState<Counts | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [previewed, setPreviewed] = useState("");
  const { ask, dialog } = useConfirm();
  const work = useJob(["greeting"], () => void loadCounts(name.trim()));
  const busy = saving || work.busy;

  const content = JSON.stringify([name.trim(), subject, body]);

  const loadCounts = useCallback(async (occasion: string) => {
    const res = await fetch(`/api/greeting?occasion=${encodeURIComponent(occasion)}`).catch(() => null);
    if (res?.ok) setCounts(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setName(d.greeting_name); setSubject(d.greeting_subject); setBody(d.greeting_body); })
      .catch(() => setErr("The message could not be loaded. Refresh the page."));
  }, []);

  useEffect(() => {
    if (!name.trim()) return;
    const t = setTimeout(() => void loadCounts(name.trim()), 400);
    return () => clearTimeout(t);
  }, [name, loadCounts]);

  const waiting = counts?.waiting[audience] ?? 0;
  const now = Math.min(parseInt(batchText, 10) || 0, waiting);
  const ready = Boolean(name.trim() && subject.trim() && body.trim());
  const isPreviewed = previewed === content;

  async function send(mode: "test" | "live") {
    setErr("");
    if (mode === "live") {
      const who = AUDIENCES.find((x) => x.v === audience)?.l;
      const ok = await ask({ title: `Send ${plural(now, "greeting")} now?`, text: `Subject: ${subject}\nTo: ${who}\n\nThis cannot be undone.`, yes: `Send ${plural(now, "greeting")}` });
      if (ok !== "yes") return;
    }
    setSaving(true);
    const saved = await post("/api/settings", { greeting_name: name.trim(), greeting_subject: subject, greeting_body: body }).catch(() => null);
    setSaving(false);
    if (!saved?.ok) { setErr("The message was not saved, so nothing was sent. Please try again."); return; }
    const job = await work.start("greeting", { mode, audience, limit: now || 1, to: previewTo.trim() });
    if (mode === "test" && job?.status === "done") setPreviewed(content);
  }

  return (
    <main className="mx-auto max-w-[760px] px-5 py-8 md:px-8">
      {dialog}
      <PageTitle title="Greeting">Send one message, such as a New Year wish, to partners and shops you know.</PageTitle>
      {err && <Notice tone="bad">{err}</Notice>}

      <section className={card}>
        <h2 className="mb-3 font-medium">1. Write the message</h2>
        <label className="mb-3 block text-xs text-muted">Occasion (each address gets one email per occasion)
          <input className={`${field} mt-1`} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="mb-3 block text-xs text-muted">Subject
          <input className={`${field} mt-1`} value={subject} disabled={busy} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="block text-xs text-muted">Message
          <textarea className={`${field} mt-1 h-64 resize-y leading-relaxed`} value={body} disabled={busy} onChange={(e) => setBody(e.target.value)} />
        </label>
        <p className="mt-2 text-xs text-muted2">An unsubscribe link is added automatically.</p>
      </section>

      <section className={card}>
        <h2 className="mb-1 font-medium">2. See it in your own inbox</h2>
        <p className="mb-3 text-sm text-muted">Only you get this copy.</p>
        <div className="flex flex-wrap gap-2">
          <input type="email" aria-label="Your email" placeholder="Your email" className={`${field} min-w-[200px] flex-1`} value={previewTo} disabled={busy} onChange={(e) => setPreviewTo(e.target.value)} />
          <button className={gold} disabled={busy || !ready || !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(previewTo.trim())} onClick={() => send("test")}>Send me a copy</button>
        </div>
        {isPreviewed && <p className="mt-2 text-sm text-good">Sent. Check your inbox, and the Promotions and Spam folders.</p>}
      </section>

      <section className={card}>
        <h2 className="mb-3 font-medium">3. Send it</h2>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <select aria-label="Who gets it" className={`${field} min-w-[220px] flex-1`} value={audience} disabled={busy} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((x) => <option key={x.v} value={x.v}>{x.l} ({counts?.waiting[x.v] ?? "…"})</option>)}
          </select>
          <NumberBox label="How many now" value={batchText} onChange={setBatchText} disabled={busy} />
        </div>
        <p className="mb-3 text-sm text-muted">{waiting} still to send, {counts?.sent ?? 0} already sent for this occasion.</p>
        <button className={gold} disabled={busy || !ready || !isPreviewed || now === 0} onClick={() => send("live")}>{busy ? "Working…" : `Send ${plural(now, "greeting")}`}</button>
        {!isPreviewed && <p className="mt-2 text-xs text-muted2">Send yourself a copy first.</p>}
      </section>

      <JobStatus job={work.job} error={work.error} />
    </main>
  );
}
