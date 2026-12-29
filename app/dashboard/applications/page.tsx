"use client";

import { useCallback, useEffect, useState } from "react";
import { Notice, PageTitle, card, danger, field, ghost, gold, post, useConfirm, when } from "../ui";

type App = {
  id: string; business_name: string | null; contact_name: string | null; email: string | null; website: string | null;
  country: string | null; city: string | null; notes: string | null; application_status: string | null; applied_at: string | null;
};
type EmailResult = { ok: boolean; dry?: boolean; skipped?: boolean; reason?: string };

const TABS = [{ v: "pending", l: "New" }, { v: "approved", l: "Approved" }, { v: "rejected", l: "Rejected" }];
const statusOf = (a: App) => a.application_status || "pending";
const why = (r?: string) => (r === "suppressed" ? "this address is blocked or unsubscribed" : r === "no email" ? "there is no email address" : r || "unknown problem");

export default function Applications() {
  const [apps, setApps] = useState<App[] | null>(null);
  const [tab, setTab] = useState("pending");
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [mail, setMail] = useState<{ id: string; subject: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { ask, dialog } = useConfirm();

  const load = useCallback(async () => {
    const res = await fetch("/api/applications").catch(() => null);
    if (res?.ok) setApps(await res.json());
    else setMsg({ tone: "bad", text: "The applications could not be loaded. Refresh the page." });
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function call(url: string, data: unknown, done: (email?: EmailResult) => { tone: "good" | "bad"; text: string }) {
    setBusy(true); setMsg(null);
    const res = await post(url, data).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    setMsg(res?.ok ? done(d.email) : { tone: "bad", text: `Something went wrong${d?.error ? `: ${d.error}` : ""}. Check the list below before you try again.` });
    await load();
    setBusy(false);
    return Boolean(res?.ok);
  }

  async function decide(a: App, status: "approved" | "rejected") {
    const verb = status === "approved" ? "Approve" : "Reject";
    const answer = await ask({
      title: `${verb} ${a.business_name || "this application"}?`,
      text: `We can also email the answer to ${a.email}. You can read or change that text in Settings.`,
      yes: `${verb} and send email`, other: `${verb} without email`, bad: status === "rejected",
    });
    if (!answer) return;
    await call("/api/applications/action", { id: a.id, status, mode: answer === "yes" ? "live" : "dry" }, (email) =>
      answer === "yes" && !email?.ok
        ? { tone: "bad", text: `${a.business_name} is ${status}, but no email was sent: ${why(email?.reason)}.` }
        : { tone: "good", text: `${a.business_name} is ${status}.${answer === "yes" ? ` Email sent to ${a.email}.` : " No email was sent."}` });
  }

  const reopen = (a: App) => call("/api/applications/action", { id: a.id, status: "pending", mode: "dry" }, () => ({ tone: "good", text: `${a.business_name} is back in New.` }));

  async function remove(a: App) {
    if (await ask({ title: `Delete ${a.business_name || "this application"}?`, text: "The application is removed for good. No email is sent.", yes: "Delete", bad: true }) !== "yes") return;
    await call("/api/applications/delete", { id: a.id }, () => ({ tone: "good", text: `${a.business_name} was deleted.` }));
  }

  async function sendMail(a: App) {
    if (!mail) return;
    const sent = await call("/api/applications/email", { ...mail, mode: "live" }, (email) =>
      email?.ok ? { tone: "good", text: `Email sent to ${a.email}.` } : { tone: "bad", text: `No email was sent: ${why(email?.reason)}.` });
    if (sent) setMail(null);
  }

  const count = (v: string) => apps?.filter((a) => statusOf(a) === v).length ?? 0;
  const shown = apps?.filter((a) => statusOf(a) === tab) ?? [];

  return (
    <main className="mx-auto max-w-[820px] px-5 py-8 md:px-8">
      {dialog}
      <PageTitle title="Applications">Shops that asked to become a partner on b2b.neophytoujewellery.com.</PageTitle>

      <div className="mb-5 inline-flex gap-1 rounded-xl border border-line bg-ink2 p-1">
        {TABS.map((t) => (
          <button key={t.v} aria-pressed={tab === t.v} onClick={() => setTab(t.v)}
            className={`rounded-lg px-3 py-1.5 text-sm transition ${tab === t.v ? "bg-ink3 text-gold" : "text-muted hover:text-ivory"}`}>{t.l} ({count(t.v)})</button>
        ))}
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      {!apps ? !msg && <p className="text-muted">Loading…</p> : shown.length === 0 ? <p className={`${card} text-sm text-muted`}>Nothing here.</p> : (
        <div className="flex flex-col gap-4">
          {shown.map((a) => (
            <article key={a.id} className={card}>
              <h2 className="font-medium">{a.business_name || "(no name)"}</h2>
              <div className="mt-3 space-y-1.5 text-sm">
                <Row k="Contact" v={a.contact_name} />
                <Row k="Email" v={a.email} />
                <Row k="Website" v={a.website} />
                <Row k="Place" v={[a.city, a.country].filter(Boolean).join(", ")} />
                <Row k="Applied" v={when(a.applied_at)} />
                <Row k="Notes" v={a.notes} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {statusOf(a) !== "approved" && <button className={gold} disabled={busy} onClick={() => decide(a, "approved")}>Approve</button>}
                {statusOf(a) !== "rejected" && <button className={ghost} disabled={busy} onClick={() => decide(a, "rejected")}>Reject</button>}
                {statusOf(a) !== "pending" && <button className={ghost} disabled={busy} onClick={() => reopen(a)}>Move back to New</button>}
                <button className={ghost} disabled={busy} onClick={() => setMail(mail?.id === a.id ? null : { id: a.id, subject: "", body: "" })}>Write an email</button>
                <button className={danger} disabled={busy} onClick={() => remove(a)}>Delete</button>
              </div>
              {mail?.id === a.id && (
                <div className="mt-4 border-t border-line pt-4">
                  <input aria-label="Subject" placeholder="Subject" className={`${field} mb-2`} value={mail.subject} disabled={busy} onChange={(e) => setMail({ ...mail, subject: e.target.value })} />
                  <textarea aria-label="Message" placeholder="Your message" className={`${field} mb-3 h-40 resize-y leading-relaxed`} value={mail.body} disabled={busy} onChange={(e) => setMail({ ...mail, body: e.target.value })} />
                  <button className={gold} disabled={busy || !mail.subject.trim() || !mail.body.trim()} onClick={() => sendMail(a)}>{busy ? "Sending…" : `Send to ${a.email}`}</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function Row({ k, v }: { k: string; v?: string | null }) {
  if (!v) return null;
  return <div className="flex gap-4"><span className="w-20 shrink-0 text-muted2">{k}</span><span className="min-w-0 break-words">{v}</span></div>;
}
