"use client";

import { useEffect, useState, useCallback } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Draft = any;

export default function Review() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "good" | "muted" } | null>(null);

  const flash = (text: string, tone: "good" | "muted" = "good") => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const load = useCallback(async () => {
    const res = await fetch("/api/drafts");
    if (res.ok) setDrafts(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/drafts")
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) setDrafts(data);
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const update = (id: number, patch: Partial<Draft>) =>
    setDrafts((ds) => ds.map((d) => (Number(d.id) === id ? { ...d, ...patch } : d)));

  async function save(d: Draft, approved?: boolean) {
    update(Number(d.id), { _saving: true });
    const res = await fetch(`/api/drafts/${d.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject: d.draft_subject, body: d.draft_body, approved }),
    });
    update(Number(d.id), {
      _saving: false,
      _saved: res.ok,
      draft_status: approved === true ? "approved" : approved === false ? "generated" : d.draft_status,
    });
    setTimeout(() => update(Number(d.id), { _saved: false }), 1500);
  }

  async function approveAll(approved: boolean) {
    setBulkBusy(true);
    const res = await fetch("/api/drafts/approve-all", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved }),
    });
    const data = await res.json().catch(() => ({}));
    await load();
    setBulkBusy(false);
    if (approved) {
      flash(`✓ All drafts approved (${data.approved ?? ""}). Next: go to Controls → Send.`, "good");
    } else {
      flash("All drafts moved back to draft (nothing is approved now).", "muted");
    }
  }

  const withDraft = drafts.filter((d) => d.email_valid === "valid" && d.draft_body);
  const approved = drafts.filter((d) => d.draft_status === "approved").length;
  const pending = withDraft.filter((d) => d.draft_status !== "approved").length;
  const field = "w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-gold";

  return (
    <div className="mx-auto max-w-[820px] px-6 py-8 md:px-10">
      <header className="mb-6 flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-medium">Review &amp; approve</h1>
        <a href="/dashboard" className="text-sm text-muted2 hover:text-ivory">← Back to dashboard</a>
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ink2 px-4 py-3">
        <div className="text-sm text-muted">
          <span className="text-ivory">{approved}</span> of {withDraft.length} approved · only approved drafts are sent
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => approveAll(false)}
            disabled={bulkBusy || approved === 0}
            className="rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition hover:text-ivory disabled:opacity-40"
          >
            Un-approve all
          </button>
          <button
            onClick={() => approveAll(true)}
            disabled={bulkBusy || pending === 0}
            className="rounded-lg bg-gold px-4 py-1.5 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40"
          >
            {bulkBusy ? "Working…" : pending === 0 ? "All approved ✓" : `Approve all (${pending})`}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-muted">Loading…</div>
      ) : drafts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-ink2 p-6 text-muted">
          No drafts yet. In the Leads tab, mark some leads for sending, then run <span className="text-ivory">Generate drafts</span> in Controls.
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {drafts.map((d) => {
            const noEmail = d.email_valid !== "valid";
            const noDraft = !d.draft_body;
            return (
              <div key={d.id} className={`rounded-2xl border p-5 ${d.draft_status === "approved" ? "border-good/40 bg-good/[0.04]" : "border-line bg-ink2"}`}>
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{d.business_name}</div>
                    <div className="text-xs text-muted2">{d.city} · {d.email || "no email"}</div>
                  </div>
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${
                    d.draft_status === "approved" ? "bg-good/15 text-good"
                    : d.draft_status === "generated" ? "bg-gold/15 text-gold"
                    : "bg-muted/15 text-muted"}`}>
                    {d.draft_status || "none"}
                  </span>
                </div>

                {noEmail ? (
                  <div className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">
                    No valid email — this lead can’t be emailed, so it won’t be sent.
                  </div>
                ) : noDraft ? (
                  <div className="rounded-lg border border-line bg-ink px-3 py-2 text-sm text-muted">
                    No draft yet. Run “Generate drafts” in Controls.
                  </div>
                ) : (
                  <>
                    <label className="mb-1 block text-xs text-muted2">Subject</label>
                    <input
                      className={`${field} mb-3`}
                      value={d.draft_subject || ""}
                      onChange={(e) => update(Number(d.id), { draft_subject: e.target.value })}
                    />
                    <label className="mb-1 block text-xs text-muted2">Body</label>
                    <textarea
                      className={`${field} mb-3 h-56 resize-y font-mono text-[0.82rem] leading-relaxed`}
                      value={d.draft_body || ""}
                      onChange={(e) => update(Number(d.id), { draft_body: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => save(d)}
                        disabled={d._saving}
                        className="rounded-lg border border-line px-4 py-2 text-sm text-ivory transition hover:border-gold disabled:opacity-40"
                      >
                        {d._saving ? "Saving…" : "Save"}
                      </button>
                      {d.draft_status === "approved" ? (
                        <button
                          onClick={() => save(d, false)}
                          className="rounded-lg border border-good/40 px-4 py-2 text-sm text-good transition hover:bg-good/10"
                        >
                          Un-approve
                        </button>
                      ) : (
                        <button
                          onClick={() => save(d, true)}
                          className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105"
                        >
                          Approve
                        </button>
                      )}
                      {d._saved && <span className="text-sm text-good">Saved</span>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {withDraft.length > 0 && (
        <div className="mt-8 rounded-xl border border-line bg-ink2 px-4 py-3 text-sm text-muted">
          When you’re happy, go to <a href="/dashboard/controls" className="text-gold hover:underline">Controls → Send</a>.
          Only <span className="text-ivory">approved</span> drafts are emailed (dry-run and test first).
        </div>
      )}

      {/* toast */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-5 py-3 text-sm shadow-lg ${
            toast.tone === "good" ? "border-gold/40 bg-ink2 text-gold" : "border-line bg-ink2 text-muted"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}