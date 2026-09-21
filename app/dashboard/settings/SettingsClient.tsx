"use client";

import { useEffect, useState } from "react";

type AdminRow = { id: number; email: string; created_at: string };

const field = "w-full rounded-xl border border-line bg-ink2 px-4 py-2.5 text-ivory outline-none focus:border-gold";
const btn = "rounded-xl bg-gold px-4 py-2.5 font-semibold text-ink transition hover:brightness-105 disabled:opacity-50";
const card = "rounded-2xl border border-line bg-ink2 p-6";

type Msg = { ok: boolean; text: string } | null;

function PasswordField({
  value, onChange, placeholder, required, minLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  required?: boolean;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        className="w-full rounded-xl border border-line bg-ink2 px-4 py-2.5 pr-11 text-ivory outline-none focus:border-gold"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted2 transition hover:text-ivory"
        aria-label={show ? "Hide password" : "Show password"}
        tabIndex={-1}
      >
        {show ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
            <path d="M9.4 5.2A9.5 9.5 0 0112 5c5 0 9 4 10 7a12.8 12.8 0 01-2.4 3.4M6.2 6.6A12.7 12.7 0 002 12c1 3 5 7 10 7 1.2 0 2.3-.2 3.3-.6" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}
export default function SettingsClient({ email, admins }: { email: string; admins: AdminRow[] }) {
  const [list, setList] = useState<AdminRow[]>(admins);

  const [s, setS] = useState<Record<string, string>>({
    outreach_base: "", approval_subject: "", approval_body: "", rejection_subject: "", rejection_body: "",
    followup_subject: "", followup_body: "", followup_max: "2", followup_days: "7",
  });
  const [outMsg, setOutMsg] = useState<Msg>(null);
  const [appMsg, setAppMsg] = useState<Msg>(null);
  const [fuMsg, setFuMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState("");

  const [cur, setCur] = useState(""); const [next, setNext] = useState("");
  const [pwMsg, setPwMsg] = useState<Msg>(null); const [pwBusy, setPwBusy] = useState(false);
  const [newEmail, setNewEmail] = useState(""); const [newPass, setNewPass] = useState("");
  const [addMsg, setAddMsg] = useState<Msg>(null); const [addBusy, setAddBusy] = useState(false);

  useEffect(() => {
    fetch("/api/settings").then((r) => (r.ok ? r.json() : null)).then((d) => d && setS((x) => ({ ...x, ...d })));
  }, []);

  const upd = (k: string, v: string) => setS((x) => ({ ...x, [k]: v }));

  async function saveKeys(keys: string[], which: string, setMsg: (m: Msg) => void) {
    setBusy(which); setMsg(null);
    const payload: Record<string, string> = {};
    keys.forEach((k) => (payload[k] = s[k]));
    const res = await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setBusy("");
    setMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: "Could not save." });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault(); setPwBusy(true); setPwMsg(null);
    const res = await fetch("/api/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: cur, next }) });
    const data = await res.json(); setPwBusy(false);
    if (res.ok) { setPwMsg({ ok: true, text: "Password changed." }); setCur(""); setNext(""); }
    else setPwMsg({ ok: false, text: data.error || "Something went wrong." });
  }

  async function addAdmin(e: React.FormEvent) {
    e.preventDefault(); setAddBusy(true); setAddMsg(null);
    const res = await fetch("/api/admins", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: newEmail, password: newPass }) });
    const data = await res.json(); setAddBusy(false);
    if (res.ok) {
      setAddMsg({ ok: true, text: `Admin ${data.admin.email} added.` });
      setList((l) => [...l, { id: data.admin.id, email: data.admin.email, created_at: new Date().toISOString() }]);
      setNewEmail(""); setNewPass("");
    } else setAddMsg({ ok: false, text: data.error || "Something went wrong." });
  }

  const msg = (m: Msg) => (m ? <div className={`mt-1 text-sm ${m.ok ? "text-good" : "text-bad"}`}>{m.text}</div> : <div className="mt-1 min-h-[1.25rem]" />);

  return (
    <div className="mx-auto max-w-[720px] px-6 py-8 md:px-10">
      <header className="mb-8 flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-medium">Settings</h1>
        <a href="/dashboard" className="text-sm text-muted2 hover:text-ivory">← Back to dashboard</a>
      </header>
      <p className="mb-8 text-sm text-muted">Signed in as <span className="text-ivory">{email}</span></p>

      <section className={card}>
        <h2 className="mb-2 font-display text-lg">Outreach message</h2>
        <p className="mb-4 text-sm text-muted">The base pitch AI personalises for each retailer.</p>
        <textarea value={s.outreach_base} onChange={(e) => upd("outreach_base", e.target.value)} className={`${field} h-44 resize-y leading-relaxed`} />
        <div className="mt-3"><button disabled={busy === "out"} className={btn} onClick={() => saveKeys(["outreach_base"], "out", setOutMsg)}>{busy === "out" ? "Saving…" : "Save message"}</button></div>
        {msg(outMsg)}
      </section>

      <section className={`${card} mt-6`}>
        <h2 className="mb-2 font-display text-lg">Application emails</h2>
        <p className="mb-4 text-sm text-muted">Sent when you approve or reject an application. Placeholders: <span className="text-gold">{"{contact}"}</span>, <span className="text-gold">{"{business}"}</span>, <span className="text-gold">{"{sender}"}</span>.</p>
        <label className="mb-1 block text-xs text-muted2">Approval — subject</label>
        <input value={s.approval_subject} onChange={(e) => upd("approval_subject", e.target.value)} className={`${field} mb-3`} />
        <label className="mb-1 block text-xs text-muted2">Approval — body</label>
        <textarea value={s.approval_body} onChange={(e) => upd("approval_body", e.target.value)} className={`${field} mb-5 h-40 resize-y leading-relaxed`} />
        <label className="mb-1 block text-xs text-muted2">Rejection — subject</label>
        <input value={s.rejection_subject} onChange={(e) => upd("rejection_subject", e.target.value)} className={`${field} mb-3`} />
        <label className="mb-1 block text-xs text-muted2">Rejection — body</label>
        <textarea value={s.rejection_body} onChange={(e) => upd("rejection_body", e.target.value)} className={`${field} mb-3 h-40 resize-y leading-relaxed`} />
        <button disabled={busy === "app"} className={btn} onClick={() => saveKeys(["approval_subject", "approval_body", "rejection_subject", "rejection_body"], "app", setAppMsg)}>{busy === "app" ? "Saving…" : "Save application emails"}</button>
        {msg(appMsg)}
      </section>

      <section className={`${card} mt-6`}>
        <h2 className="mb-2 font-display text-lg">Follow-up emails</h2>
        <p className="mb-4 text-sm text-muted">Sent to retailers who received the first email but didn’t reply. Never sent to anyone who unsubscribed, bounced or replied. Placeholders: <span className="text-gold">{"{contact}"}</span>, <span className="text-gold">{"{business}"}</span>, <span className="text-gold">{"{sender}"}</span>.</p>
        <label className="mb-1 block text-xs text-muted2">Follow-up — subject</label>
        <input value={s.followup_subject} onChange={(e) => upd("followup_subject", e.target.value)} className={`${field} mb-3`} />
        <label className="mb-1 block text-xs text-muted2">Follow-up — body</label>
        <textarea value={s.followup_body} onChange={(e) => upd("followup_body", e.target.value)} className={`${field} mb-4 h-40 resize-y leading-relaxed`} />
        <div className="mb-4 flex flex-wrap gap-4">
          <div>
            <label className="mb-1 block text-xs text-muted2">Max follow-ups per lead</label>
            <input type="number" min={1} max={5} value={s.followup_max} onChange={(e) => upd("followup_max", e.target.value)} className={`${field} w-40`} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted2">Days between emails</label>
            <input type="number" min={1} max={60} value={s.followup_days} onChange={(e) => upd("followup_days", e.target.value)} className={`${field} w-40`} />
          </div>
        </div>
        <button disabled={busy === "fu"} className={btn} onClick={() => saveKeys(["followup_subject", "followup_body", "followup_max", "followup_days"], "fu", setFuMsg)}>{busy === "fu" ? "Saving…" : "Save follow-up settings"}</button>
        {msg(fuMsg)}
      </section>

      <section className={`${card} mt-6`}>
        <h2 className="mb-4 font-display text-lg">Change your password</h2>
        <form onSubmit={changePassword} className="flex flex-col gap-3">
          <PasswordField value={cur} onChange={setCur} placeholder="Current password" required />
          <PasswordField value={next} onChange={setNext} placeholder="New password (8+ characters)" required minLength={8} />
          <div><button disabled={pwBusy} className={btn}>{pwBusy ? "Saving…" : "Change password"}</button></div>
          {msg(pwMsg)}
        </form>
      </section>

      <section className={`${card} mt-6`}>
        <h2 className="mb-4 font-display text-lg">Add an admin</h2>
        <form onSubmit={addAdmin} className="flex flex-col gap-3">
          <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email" required className={field} />
          <PasswordField value={newPass} onChange={setNewPass} placeholder="Password (8+ characters)" required minLength={8} />
          <div><button disabled={addBusy} className={btn}>{addBusy ? "Adding…" : "Add admin"}</button></div>
          {msg(addMsg)}
        </form>
      </section>

      <section className={`${card} mt-6`}>
        <h2 className="mb-4 font-display text-lg">Admins</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-muted2"><th className="border-b border-line px-3 py-2 text-left font-medium">Email</th><th className="border-b border-line px-3 py-2 text-left font-medium">Added</th></tr></thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id}>
                <td className="border-b border-line px-3 py-2.5">{a.email}</td>
                <td className="border-b border-line px-3 py-2.5 text-muted2">{new Date(a.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}