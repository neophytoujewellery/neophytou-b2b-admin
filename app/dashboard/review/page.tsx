"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { JobStatus, Notice, NumberBox, PageTitle, card, field, ghost, gold, plural, post, useConfirm, useJob } from "../ui";

type Draft = {
  id: string; business_name: string | null; city: string | null; country: string | null; email: string;
  draft_subject: string | null; draft_body: string | null; draft_status: string | null; dirty?: boolean;
};

export default function Emails() {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [info, setInfo] = useState({ chosen: 0, alreadySent: 0 });
  const [writeN, setWriteN] = useState("10");
  const [sendN, setSendN] = useState("30");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { ask, dialog } = useConfirm();

  const load = useCallback(async () => {
    const res = await fetch("/api/drafts").catch(() => null);
    if (!res?.ok) { setErr("The emails could not be loaded. Refresh the page."); return; }
    const d = await res.json();
    setInfo({ chosen: d.chosen, alreadySent: d.alreadySent });
    // Keep anything the user is still typing.
    setDrafts((old) => d.drafts.map((n: Draft) => old?.find((o) => o.id === n.id && o.dirty) ?? n));
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const work = useJob(["draft", "send"], () => void load());
  const locked = busy || work.busy;

  const all = drafts ?? [];
  const written = all.filter((d) => d.draft_body);
  const missing = all.length - written.length;
  const approved = written.filter((d) => d.draft_status === "approved");
  const waiting = written.length - approved.length;
  const now = Math.min(parseInt(sendN, 10) || 0, approved.length);
  const writeNow = Math.min(parseInt(writeN, 10) || 0, missing);

  const edit = (id: string, patch: Partial<Draft>) => setDrafts((ds) => ds?.map((d) => (d.id === id ? { ...d, ...patch } : d)) ?? null);

  async function store(d: Draft, approve?: boolean) {
    const res = await post(`/api/drafts/${d.id}`, { subject: d.draft_subject, body: d.draft_body, approved: approve }).catch(() => null);
    if (!res?.ok) { setErr("Your change was not saved. Please try again."); return false; }
    edit(d.id, { dirty: false, ...(approve === undefined ? {} : { draft_status: approve ? "approved" : "generated" }) });
    return true;
  }
  const storeOne = async (d: Draft, approve?: boolean) => { setErr(""); setBusy(true); await store(d, approve); setBusy(false); };
  const storeEdits = async () => { for (const d of all) if (d.dirty && !(await store(d))) return false; return true; };

  async function approveAll(approve: boolean) {
    setErr(""); setBusy(true);
    if (await storeEdits()) {
      const res = await post("/api/drafts/approve-all", { approved: approve }).catch(() => null);
      if (!res?.ok) setErr("This did not work. Please try again.");
      await load();
    }
    setBusy(false);
  }

  async function rewrite() {
    if (await ask({ title: "Write them again?", text: `${plural(waiting, "email")} not approved yet will be replaced with new text. Your edits to them will be lost.`, yes: "Write again", bad: true }) !== "yes") return;
    setDrafts((ds) => ds?.map((d) => ({ ...d, dirty: false })) ?? null);
    await work.start("draft", { redo: true });
  }

  async function send() {
    const ok = await ask({ title: `Send ${plural(now, "email")} now?`, text: "They go to real shops straight away. This cannot be undone.", yes: `Send ${plural(now, "email")}` });
    if (ok !== "yes") return;
    setErr(""); setBusy(true);
    const stored = await storeEdits();
    setBusy(false);
    if (stored) await work.start("send", { mode: "live", limit: now });
  }

  return (
    <main className="mx-auto max-w-[820px] px-5 py-8 md:px-8">
      {dialog}
      <PageTitle title="Write and send">Each shop on your list gets its own email. Read it, change it if you like, approve it, then send. Only approved emails are sent.</PageTitle>
      {err && <Notice tone="bad">{err}</Notice>}

      {drafts === null ? !err && <p className="text-muted">Loading…</p> : all.length === 0 ? (
        <section className={card}>
          <h2 className="font-medium">{info.alreadySent > 0 ? "Everyone on your list has been emailed" : "Your list is empty"}</h2>
          <p className="mb-4 mt-1 text-sm text-muted">Choose the shops you want to email next.</p>
          <Link href="/dashboard/leads" className={gold}>Choose shops</Link>
          <JobStatus job={work.job} error={work.error} />
        </section>
      ) : (
        <>
          {missing > 0 && (
            <section className={`${card} mb-4`}>
              <h2 className="font-medium">Write the emails</h2>
              <p className="mb-3 mt-1 text-sm text-muted">{plural(missing, "shop")} on your list {missing === 1 ? "has" : "have"} no email yet. The text is based on your message in Settings and the shop&apos;s own website.</p>
              <div className="flex flex-wrap items-center gap-3">
                <NumberBox label="How many" value={writeN} onChange={setWriteN} disabled={locked} />
                <button className={gold} disabled={locked || writeNow === 0} onClick={() => work.start("draft", { limit: writeNow })}>Write {plural(writeNow, "email")}</button>
              </div>
            </section>
          )}

          {written.length > 0 && (
            <section className={`${card} mb-4`}>
              <h2 className="font-medium">Send</h2>
              <p className="mb-3 mt-1 text-sm text-muted">{plural(approved.length, "email")} approved, {waiting} waiting for your approval.</p>
              <div className="flex flex-wrap items-center gap-3">
                <NumberBox label="How many now" value={sendN} onChange={setSendN} disabled={locked} />
                <button className={gold} disabled={locked || now === 0} onClick={send}>Send {plural(now, "email")}</button>
              </div>
            </section>
          )}

          <JobStatus job={work.job} error={work.error} />

          {written.length > 0 && (
            <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl">Emails to read</h2>
              <div className="flex flex-wrap gap-2">
                {waiting > 0 && <button className={ghost} disabled={locked} onClick={rewrite}>Write again</button>}
                {waiting > 0
                  ? <button className={gold} disabled={locked} onClick={() => approveAll(true)}>Approve all ({waiting})</button>
                  : <button className={ghost} disabled={locked} onClick={() => approveAll(false)}>Undo all approvals</button>}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            {written.map((d) => {
              const ok = d.draft_status === "approved";
              return (
                <article key={d.id} className={`rounded-2xl border p-5 ${ok ? "border-good/40 bg-good/[0.04]" : "border-line bg-ink2"}`}>
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium">{d.business_name || "(no name)"}</h3>
                      <div className="text-xs text-muted2">{[d.city, d.country].filter(Boolean).join(", ")} · {d.email}</div>
                    </div>
                    <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${ok ? "bg-good/15 text-good" : "bg-gold/15 text-gold"}`}>{ok ? "Approved" : "To approve"}</span>
                  </div>
                  <label className="mb-3 block text-xs text-muted2">Subject
                    <input className={`${field} mt-1 text-ivory`} value={d.draft_subject ?? ""} disabled={locked} onChange={(e) => edit(d.id, { draft_subject: e.target.value, dirty: true })} />
                  </label>
                  <label className="mb-3 block text-xs text-muted2">Email
                    <textarea className={`${field} mt-1 h-60 resize-y leading-relaxed text-ivory`} value={d.draft_body ?? ""} disabled={locked} onChange={(e) => edit(d.id, { draft_body: e.target.value, dirty: true })} />
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {ok
                      ? <button className={ghost} disabled={locked} onClick={() => storeOne(d, false)}>Undo approval</button>
                      : <button className={gold} disabled={locked || !d.draft_body?.trim() || !d.draft_subject?.trim()} onClick={() => storeOne(d, true)}>Approve</button>}
                    {d.dirty && <button className={ghost} disabled={locked} onClick={() => storeOne(d)}>Save changes</button>}
                    {d.dirty && <span className="text-xs text-gold">Not saved yet</span>}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
