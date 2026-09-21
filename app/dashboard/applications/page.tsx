"use client";

import { useEffect, useState, useCallback } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type App = any;

const TABS = ["pending", "approved", "rejected"] as const;
const MODES = [
  { v: "dry", l: "Dry-run (no email)" },
  { v: "test", l: "Test (to your inbox)" },
  { v: "live", l: "Live (to applicant)" },
];

export default function Applications() {
  const [apps, setApps] = useState<App[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]>("pending");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const [mode, setMode] = useState("dry");
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [mail, setMail] = useState<{ app: App; subject: string; body: string } | null>(null);
  const [sending, setSending] = useState(false);

  const flash = (ok: boolean, text: string) => { setToast({ ok, text }); setTimeout(() => setToast(null), 4500); };

  const load = useCallback(async () => {
    const res = await fetch("/api/applications");
    if (res.ok) setApps(await res.json());
    setLoading(false);
  }, []);
  useEffect(() => {
    const loadApplications = async () => {
      await load();
    };
    void loadApplications();
  }, [load]);

  function emailResultText(email: any) {
    if (!email || email.skipped) return "status updated";
    if (!email.ok) return `status updated, but email not sent (${email.reason})`;
    if (email.dry) return "status updated · dry-run (no email sent)";
    return `status updated · email sent (${Array.isArray(email.to) ? "test inbox" : "applicant"})`;
  }

  async function setStatus(id: number, status: string) {
    if (mode === "live" && (status === "approved" || status === "rejected")) {
      if (!window.confirm(`LIVE — this emails the real applicant a ${status} message. Continue?`)) return;
    }
    setApps((a) => a.map((x) => (Number(x.id) === id ? { ...x, application_status: status } : x)));
    const res = await fetch("/api/applications/action", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, mode }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) flash(true, `${status}: ${emailResultText(data.email)}`);
    else flash(false, data.error || "Something went wrong.");
  }

  async function sendManual() {
    if (!mail) return;
    if (mode === "live" && !window.confirm("LIVE — this emails the real applicant. Continue?")) return;
    setSending(true);
    const res = await fetch("/api/applications/email", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: mail.app.id, subject: mail.subject, body: mail.body, mode }),
    });
    const data = await res.json().catch(() => ({}));
    setSending(false);
    if (res.ok) { flash(true, emailResultText(data.email)); setMail(null); }
    else flash(false, data.error || "Could not send.");
  }

  const statusOf = (a: App) => a.application_status || "pending";
  const count = (t: string) => apps.filter((a) => statusOf(a) === t).length;
  const shown = apps.filter((a) => statusOf(a) === tab);

  const badge: Record<string, string> = { pending: "bg-gold/15 text-gold", approved: "bg-good/15 text-good", rejected: "bg-bad/15 text-bad" };
  const tabClass = (t: string) => `rounded-lg px-3 py-1.5 text-sm capitalize transition ${tab === t ? "bg-ink3 text-ivory" : "text-muted hover:text-ivory"}`;

  return (
    <div className="mx-auto max-w-[900px] px-6 py-8 md:px-10">
      <header className="mb-6 flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-medium">Applications</h1>
        <button onClick={load} className="text-sm text-muted2 hover:text-ivory">Refresh</button>
      </header>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-ink2 p-1">
          {TABS.map((t) => (<button key={t} className={tabClass(t)} onClick={() => setTab(t)}>{t} ({count(t)})</button>))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          Email mode
          <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded-lg border border-line bg-ink3 px-3 py-1.5 text-sm outline-none focus:border-gold">
            {MODES.map((m) => (<option key={m.v} value={m.v}>{m.l}</option>))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="text-muted">Loading…</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-ink2 p-6 text-muted">No {tab} applications.</div>
      ) : (
        <div className="flex flex-col gap-4">
          {shown.map((a) => {
            const open = openId === Number(a.id);
            return (
              <div key={a.id} className="rounded-2xl border border-line bg-ink2 p-5">
                <div className="flex items-start justify-between gap-3">
                  <button onClick={() => setOpenId(open ? null : Number(a.id))} className="text-left">
                    <div className="font-medium">{a.business_name || "(no name)"}</div>
                    <div className="text-xs text-muted2">{[a.city, a.country].filter(Boolean).join(", ")} · {a.email}</div>
                  </button>
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${badge[statusOf(a)]}`}>{statusOf(a)}</span>
                </div>

                {open && (
                  <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                    <Row k="Contact" v={a.contact_name} />
                    <Row k="Email" v={a.email} />
                    <Row k="Website" v={a.website} />
                    <Row k="Country / City" v={[a.country, a.city].filter(Boolean).join(" / ")} />
                    <Row k="Email valid" v={a.email_valid || "not checked"} />
                    <Row k="Applied" v={a.applied_at ? new Date(a.applied_at).toLocaleString() : "—"} />
                    {a.notes && (
                      <div>
                        <div className="text-xs text-muted2">Notes</div>
                        <div className="mt-1 whitespace-pre-wrap rounded-lg border border-line bg-ink p-3 text-ivory/90">{a.notes}</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {statusOf(a) !== "approved" && (
                    <button onClick={() => setStatus(Number(a.id), "approved")} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105">Approve</button>
                  )}
                  {statusOf(a) !== "rejected" && (
                    <button onClick={() => setStatus(Number(a.id), "rejected")} className="rounded-lg border border-bad/40 px-4 py-2 text-sm text-bad transition hover:bg-bad/10">Reject</button>
                  )}
                  {statusOf(a) !== "pending" && (
                    <button onClick={() => setStatus(Number(a.id), "pending")} className="rounded-lg border border-line px-4 py-2 text-sm text-muted transition hover:text-ivory">Move to pending</button>
                  )}
                  <button onClick={() => setMail({ app: a, subject: "", body: "" })} className="rounded-lg border border-line px-4 py-2 text-sm text-ivory transition hover:border-gold">Email…</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 rounded-xl border border-line bg-ink2 px-4 py-3 text-sm text-muted2">
        Approve / reject sends the applicant your template email (edit templates in Settings). Choose the email mode above — start with dry-run or test.
      </div>

      {mail && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMail(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-line bg-ink2 p-6">
            <h2 className="mb-1 font-display text-xl">Email {mail.app.business_name}</h2>
            <p className="mb-4 text-sm text-muted2">To {mail.app.email} · mode: {mode} · placeholders {"{contact} {business} {sender}"}</p>
            <input value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} placeholder="Subject" className="mb-3 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-gold" />
            <textarea value={mail.body} onChange={(e) => setMail({ ...mail, body: e.target.value })} placeholder="Write your message…" className="mb-4 h-48 w-full resize-y rounded-lg border border-line bg-ink px-3 py-2 text-sm leading-relaxed outline-none focus:border-gold" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setMail(null)} className="rounded-lg border border-line px-4 py-2 text-sm text-muted hover:text-ivory">Cancel</button>
              <button onClick={sendManual} disabled={sending || !mail.subject || !mail.body} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40">{sending ? "Sending…" : "Send"}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-5 py-3 text-sm shadow-lg ${toast.ok ? "border-gold/40 bg-ink2 text-gold" : "border-bad/40 bg-ink2 text-bad"}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted2">{k}</span>
      <span className="text-right text-ivory/90">{v || "—"}</span>
    </div>
  );
}