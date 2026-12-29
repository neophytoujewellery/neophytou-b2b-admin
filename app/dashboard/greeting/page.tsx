"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fileText, findEmails, isEmail } from "@/lib/addresses";
import { JobStatus, Notice, NumberBox, PageTitle, card as box, field, gold, plural, post, useConfirm, useJob } from "../ui";

const AUDIENCES = [
  { v: "partners", l: "Approved partners" },
  { v: "contacted", l: "Shops we already emailed" },
  { v: "selected", l: "My saved list (Choose shops)" },
  { v: "all", l: "Everyone with a working email" },
];
const TYPED_MAX = 5000;
const some = (list: string[]) => list.slice(0, 5).join(", ") + (list.length > 5 ? ` and ${list.length - 5} more` : "");

const card = `${box} mb-4`;

type Counts = { waiting: Record<string, number>; sent: number };
type Typed = { key: string; ok: string[]; blocked: string[]; already: string[] };

export default function Greeting() {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("partners");
  const [batchText, setBatchText] = useState("30");
  const [typedText, setTypedText] = useState("");
  const [typed, setTyped] = useState<Typed | null>(null);
  const [fileMsg, setFileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [round, setRound] = useState(0); // goes up after each send, so typed addresses are checked again
  const [previewTo, setPreviewTo] = useState("");
  const [counts, setCounts] = useState<Counts | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [previewed, setPreviewed] = useState("");
  const { ask, dialog } = useConfirm();
  const work = useJob(["greeting"], () => { void loadCounts(name.trim()); setRound((r) => r + 1); });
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

  const isTyped = audience === "typed";
  const { good, wrong } = useMemo(() => findEmails(typedText), [typedText]);
  const typedKey = JSON.stringify([name.trim(), good, round]);
  const checked = typed?.key === typedKey ? typed : null;

  useEffect(() => {
    const [occasion, emails] = JSON.parse(typedKey) as [string, string[], number];
    if (!emails.length || emails.length > TYPED_MAX) return;
    const t = setTimeout(async () => {
      const res = await post("/api/greeting", { occasion, emails }).catch(() => null);
      if (res?.ok) setTyped({ key: typedKey, ...(await res.json()) });
      else setErr("The addresses could not be checked. Refresh the page.");
    }, 400);
    return () => clearTimeout(t);
  }, [typedKey]);

  async function addFile(file: File) {
    setFileMsg(null);
    try {
      const found = findEmails(await fileText(file.name, await file.arrayBuffer()));
      if (!found.good.length) { setFileMsg({ ok: false, text: `No email addresses were found in ${file.name}.` }); return; }
      setTypedText((t) => [...new Set([...t.split("\n").filter((x) => x.trim()), ...found.good, ...found.wrong])].join("\n"));
      setFileMsg({ ok: true, text: `${plural(found.good.length, "address", "addresses")} found in ${file.name}. Check the list below.` });
    } catch {
      setFileMsg({ ok: false, text: `${file.name} could not be read. In Excel, save it as .xlsx or .csv without a password, then try again.` });
    }
  }

  const waiting = isTyped ? checked?.ok.length ?? 0 : counts?.waiting[audience] ?? 0;
  const now = Math.min(parseInt(batchText, 10) || 0, waiting);
  const ready = Boolean(name.trim() && subject.trim() && body.trim());
  const isPreviewed = previewed === content;

  async function send(mode: "test" | "live") {
    setErr("");
    if (mode === "live") {
      const who = isTyped ? some(checked?.ok.slice(0, now) ?? []) : AUDIENCES.find((x) => x.v === audience)?.l;
      const cold = audience === "all" ? "\n\nThis list includes shops that have never heard from you. Some may mark the email as spam." : "";
      const ok = await ask({ title: `Send ${plural(now, "greeting")} now?`, text: `Subject: ${subject}\nTo: ${who}${cold}\n\nThis cannot be undone.`, yes: `Send ${plural(now, "greeting")}` });
      if (ok !== "yes") return;
    }
    setSaving(true);
    const saved = await post("/api/settings", { greeting_name: name.trim(), greeting_subject: subject, greeting_body: body }).catch(() => null);
    setSaving(false);
    if (!saved?.ok) { setErr("The message was not saved, so nothing was sent. Please try again."); return; }
    const job = await work.start("greeting", { mode, audience: mode === "test" ? "partners" : audience, limit: now || 1, ...(isTyped && mode === "live" ? { emails: checked?.ok } : {}), to: previewTo.trim() });
    if (mode === "test" && job?.status === "done") setPreviewed(content);
  }

  return (
    <main className="mx-auto max-w-[760px] px-5 py-8 md:px-8">
      {dialog}
      <PageTitle title="Greeting">Send one message, such as a New Year wish, to partners, shops or any addresses you type.</PageTitle>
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
          <button className={gold} disabled={busy || !ready || !isEmail(previewTo.trim())} onClick={() => send("test")}>Send me a copy</button>
        </div>
        {isPreviewed && <p className="mt-2 text-sm text-good">Sent. Check your inbox, and the Promotions and Spam folders.</p>}
      </section>

      <section className={card}>
        <h2 className="mb-3 font-medium">3. Send it</h2>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <select aria-label="Who gets it" className={`${field} min-w-[220px] flex-1`} value={audience} disabled={busy} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((x) => <option key={x.v} value={x.v}>{x.l} ({counts?.waiting[x.v] ?? "…"})</option>)}
            <option value="typed">My own list (type, or add a file)</option>
          </select>
          <NumberBox label="How many now" value={batchText} onChange={setBatchText} disabled={busy} />
        </div>
        {isTyped ? (
          <div className="mb-3">
            <label className="mb-3 block text-sm text-muted">Add an Excel or CSV file
              <input type="file" accept=".xlsx,.csv,.txt" disabled={busy} className="mt-1 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-ink3 file:px-4 file:py-2 file:text-ivory"
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void addFile(f); }} />
            </label>
            {fileMsg && <p role="status" className={`mb-2 text-sm ${fileMsg.ok ? "text-good" : "text-bad"}`}>{fileMsg.text}</p>}
            <textarea aria-label="Email addresses" placeholder={"anna@shop.com\nmaria@boutique.gr"} className={`${field} h-32 resize-y leading-relaxed`} value={typedText} disabled={busy} onChange={(e) => setTypedText(e.target.value)} />
            <div className="mt-2 space-y-1 text-sm">
              <p className="text-muted">You can also type or paste addresses here, one per line. {plural(waiting, "address", "addresses")} ready to send.</p>
              {good.length > TYPED_MAX && <p className="text-bad">Please type at most {TYPED_MAX} addresses at a time.</p>}
              {wrong.length > 0 && <p className="text-bad">Not a correct email address: {some(wrong)}</p>}
              {checked && checked.blocked.length > 0 && <p className="text-bad">Blocked or unsubscribed, will be skipped: {some(checked.blocked)}</p>}
              {checked && checked.already.length > 0 && <p className="text-gold">Already got this greeting, will be skipped: {some(checked.already)}</p>}
            </div>
          </div>
        ) : (
          <p className="mb-3 text-sm text-muted">{waiting} still to send, {counts?.sent ?? 0} already sent for this occasion.</p>
        )}
        <button className={gold} disabled={busy || !ready || !isPreviewed || now === 0} onClick={() => send("live")}>{busy ? "Working…" : `Send ${plural(now, "greeting")}`}</button>
        {!isPreviewed && <p className="mt-2 text-xs text-muted2">Send yourself a copy first.</p>}
      </section>

      <JobStatus job={work.job} error={work.error} />
    </main>
  );
}
