"use client";

import { useCallback, useEffect, useState } from "react";
import { JobStatus, Notice, NumberBox, PageTitle, card, ghost, gold, nf, plural, post, td, th, useConfirm, useJob, when } from "../ui";
import BlockList from "./BlockList";

type Sent = { id: string; business_name: string | null; email: string; last_email_at: string; delivered: boolean; opened: boolean; clicked: boolean; replied: boolean; bounced: boolean; unsubscribed: boolean };
type Data = {
  funnel: { sent: number }; events: Record<string, number>; sentLog: Sent[];
  suppression: { email: string; reason: string; created_at: string }[]; suppressionTotal: number;
};
type Due = { due: number; max: number; days: number };

const REASON: Record<string, string> = { unsubscribe: "Unsubscribed", bounce: "Address does not work", complaint: "Marked us as spam", manual: "Blocked by staff" };

function outcome(s: Sent) {
  if (s.unsubscribed) return { t: "Unsubscribed", c: "text-bad" };
  if (s.bounced) return { t: "Not delivered", c: "text-bad" };
  if (s.clicked) return { t: "Clicked a link", c: "text-good" };
  if (s.opened) return { t: "Opened", c: "text-good" };
  if (s.delivered) return { t: "Delivered", c: "text-ivory" };
  return { t: "Sent", c: "text-muted" };
}

export default function Results() {
  const [a, setA] = useState<Data | null>(null);
  const [due, setDue] = useState<Due | null>(null);
  const [n, setN] = useState("30");
  const [err, setErr] = useState("");
  const { ask, dialog } = useConfirm();

  const load = useCallback(async () => {
    try {
      const [x, y] = await Promise.all([fetch("/api/activity"), fetch("/api/followups")]);
      if (!x.ok || !y.ok) throw new Error();
      setA(await x.json()); setDue(await y.json()); setErr("");
    } catch { setErr("The results could not be loaded. Refresh the page."); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  const work = useJob(["followup"], () => void load());

  async function setReplied(id: string, replied: boolean) {
    const mark = (v: boolean) => setA((d) => d && { ...d, sentLog: d.sentLog.map((s) => (s.id === id ? { ...s, replied: v } : s)) });
    mark(replied);
    const res = await post("/api/replied", { id, replied }).catch(() => null);
    if (res?.ok) void load(); else { mark(!replied); setErr("That change was not saved. Please try again."); }
  }

  const now = Math.min(parseInt(n, 10) || 0, due?.due ?? 0);
  async function remind() {
    const ok = await ask({ title: `Send ${plural(now, "reminder")} now?`, text: "Have you ticked every shop that already replied? Ticked shops do not get a reminder.\n\nThis cannot be undone.", yes: `Send ${plural(now, "reminder")}` });
    if (ok === "yes") await work.start("followup", { mode: "live", limit: now });
  }

  const e = a?.events;
  const stats = e ? [["Sent", a!.funnel.sent], ["Delivered", e.delivered], ["Opened", e.opened], ["Clicked", e.clicked], ["Replied", e.replied], ["Not delivered", e.bounced], ["Unsubscribed", e.unsubscribed], ["Marked as spam", e.complained]] as const : [];

  return (
    <main className="mx-auto max-w-[1000px] px-5 py-8 md:px-8">
      {dialog}
      <PageTitle title="Results">What happened to the emails you sent to shops.</PageTitle>
      {err && <Notice tone="bad">{err}</Notice>}
      {!a || !due ? !err && <p className="text-muted">Loading…</p> : (
        <>
          <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(([l, v]) => (
              <div key={l} className="flex flex-col-reverse rounded-xl border border-line bg-ink2 p-4">
                <dt className="mt-1 text-sm text-muted">{l}</dt>
                <dd className="font-display tabular text-2xl font-semibold">{nf(v)}</dd>
              </div>
            ))}
          </dl>

          <section className={card}>
            <h2 className="font-medium">Reminders</h2>
            <p className="mb-3 mt-1 text-sm text-muted">
              {due.due === 0 ? "No shop needs a reminder today." : `${plural(due.due, "shop")} did not reply for ${due.days} days or more.`}{" "}
              A shop gets at most {plural(due.max, "reminder")}. You can change the text and the timing in Settings.
            </p>
            {due.due > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <NumberBox label="How many now" value={n} onChange={setN} disabled={work.busy} />
                <button className={gold} disabled={work.busy || now === 0} onClick={remind}>Send {plural(now, "reminder")}</button>
              </div>
            )}
          </section>
          <JobStatus job={work.job} error={work.error} />

          <div className="mb-2 mt-9 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl">Emails sent</h2>
            <button className={ghost} onClick={() => void load()}>Refresh</button>
          </div>
          <p className="mb-3 text-sm text-muted">Replies arrive in your mailbox, not here. When a shop replies, tick it so it gets no reminder.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead><tr><th className={th}>Shop</th><th className={th}>Sent on</th><th className={th}>Result</th><th className={th}>Replied</th></tr></thead>
              <tbody>
                {a.sentLog.map((s) => {
                  const o = outcome(s);
                  return (
                    <tr key={s.id}>
                      <td className={td}>{s.business_name}<div className="text-xs text-muted2">{s.email}</div></td>
                      <td className={`${td} text-muted`}>{when(s.last_email_at)}</td>
                      <td className={`${td} ${o.c}`}>{o.t}</td>
                      <td className={td}><input type="checkbox" aria-label={`${s.business_name} replied`} checked={s.replied} onChange={(x) => setReplied(s.id, x.target.checked)} /></td>
                    </tr>
                  );
                })}
                {a.sentLog.length === 0 && <tr><td colSpan={4} className="px-3 py-5 text-muted2">No emails sent yet.</td></tr>}
              </tbody>
            </table>
          </div>

          <h2 className="mb-2 mt-9 font-display text-xl">Blocked addresses ({nf(a.suppressionTotal)})</h2>
          <p className="mb-3 text-sm text-muted">These people never get another email from this system.</p>
          <BlockList onDone={() => void load()} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead><tr><th className={th}>Email</th><th className={th}>Why</th><th className={th}>Since</th></tr></thead>
              <tbody>
                {a.suppression.map((s) => (
                  <tr key={s.email}><td className={td}>{s.email}</td><td className={td}>{REASON[s.reason] ?? s.reason}</td><td className={`${td} text-muted`}>{when(s.created_at)}</td></tr>
                ))}
                {a.suppression.length === 0 && <tr><td colSpan={3} className="px-3 py-5 text-muted2">Nobody is blocked.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
