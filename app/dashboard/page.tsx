"use client";

import { useEffect, useState, useCallback, useRef } from "react";

const nf = (n: number) => Number(n ?? 0).toLocaleString("en-US");
const CAT_LABEL: Record<string, string> = {
  fine_diamond: "Fine diamond",
  mid_jewellery: "Mid jewellery",
  costume_or_steel: "Costume / steel",
  pawn_cashforgold: "Pawn / cash-for-gold",
  wholesaler_or_brand: "Wholesaler / brand",
  other: "Other",
};
const catChip: Record<string, string> = {
  fine_diamond: "bg-gold/15 text-gold",
  mid_jewellery: "bg-ice/15 text-ice",
};
const chipFor = (c: string) => catChip[c] ?? "bg-muted/15 text-muted";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Stats = any;
type Lead = any;

export default function Dashboard() {
  const [view, setView] = useState<"overview" | "leads">("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [markMsg, setMarkMsg] = useState("");
  const [exportScope, setExportScope] = useState("all");
  const seeded = useRef(false);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setStats)
      .catch(() => (location.href = "/login"));
  }, []);

  const loadLeads = useCallback(() => {
    fetch(`/api/leads?search=${encodeURIComponent(q)}&category=${encodeURIComponent(cat)}&limit=300`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Lead[]) => {
        setLeads(rows);
        if (!seeded.current) {
          setSelected(new Set(rows.filter((l) => l.send_selected).map((l) => Number(l.id))));
          seeded.current = true;
        }
      });
  }, [q, cat]);

  useEffect(() => {
    if (view === "leads") {
      const t = setTimeout(loadLeads, 250);
      return () => clearTimeout(t);
    }
  }, [view, loadLeads]);

  const toggle = (id: number) =>
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const allVisibleChecked = leads.length > 0 && leads.every((l) => selected.has(Number(l.id)));
  const toggleAllVisible = () =>
    setSelected((s) => {
      const n = new Set(s);
      if (allVisibleChecked) leads.forEach((l) => n.delete(Number(l.id)));
      else leads.forEach((l) => n.add(Number(l.id)));
      return n;
    });

  async function markForSending() {
    setMarkMsg("");
    const res = await fetch("/api/leads/select", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: Array.from(selected) }),
    });
    const data = await res.json();
    setMarkMsg(res.ok ? `${data.marked} lead(s) marked for sending. Generate & approve drafts, then send.` : (data.error || "Could not update."));
  }

  const f = stats?.funnel;
  const c = stats?.campaign;
  const r = stats?.rates;
  const maxTier = Math.max(1, ...(stats?.tiers?.map((t: any) => t.n) ?? [1]));

  const stages = f
    ? [
        { v: f.discovered, l: "Discovered", d: "all jewellery leads found" },
        { v: f.qualified, l: "Qualified", d: "fit score 45 and above" },
        { v: f.validEmail, l: "Valid email", d: "MX-verified, sendable" },
        { v: f.eligible, l: "Eligible to send", d: "passes every send check" },
      ]
    : [];

  const tab = (v: "overview" | "leads") =>
    `rounded-lg px-3 py-1.5 text-sm transition ${view === v ? "bg-ink3 text-ivory" : "text-muted hover:text-ivory"}`;

  return (
    <main className="mx-auto max-w-[1120px] px-5 py-7 md:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-line bg-ink2 p-1">
          <button className={tab("overview")} onClick={() => setView("overview")}>Overview</button>
          <button className={tab("leads")} onClick={() => setView("leads")}>Leads</button>
        </div>
        <div className="text-sm text-muted2">
          {stats ? `Updated ${new Date(stats.updatedAt).toLocaleString()}` : "Loading…"}
        </div>
      </div>

      {view === "overview" && stats && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4">
            {stages.map((s, i) => (
              <div key={s.l} className={`p-5 ${i > 0 ? "md:border-l md:border-line" : ""}`}>
                <div className="font-display tabular text-[2.4rem] font-semibold leading-none">{nf(s.v)}</div>
                <div className="mt-2 text-sm text-muted">{s.l}</div>
                <div className="mt-0.5 text-xs text-muted2">{s.d}</div>
              </div>
            ))}
          </div>
          <div className="mb-9 mt-2 inline-flex items-center gap-2 rounded-full border border-gold/20 bg-gold/10 px-4 py-2">
            <span className="font-display tabular font-semibold text-gold">{nf(f.fineDiamond)}</span>
            <span className="text-sm text-[#e6d3a8]">high-end targets (fine-diamond tier)</span>
          </div>

          <h2 className="mb-4 mt-9 text-[0.8rem] font-medium tracking-[0.14em] text-muted2">CAMPAIGN PERFORMANCE</h2>
          {c.sent > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {[
                  { v: `${r.delivery}%`, l: "Delivery", c: `${c.delivered} delivered` },
                  { v: `${r.open}%`, l: "Open", c: `${c.opened} opened` },
                  { v: `${r.click}%`, l: "Click", c: `${c.clicked} clicked` },
                  { v: `${r.reply}%`, l: "Reply", c: `${c.replied} replied` },
                  { v: `${r.bounce}%`, l: "Bounce", c: `${c.bounced} bounced` },
                ].map((t) => (
                  <div key={t.l} className="rounded-2xl border border-line bg-ink2 p-4">
                    <div className="font-display tabular text-2xl font-semibold">{t.v}</div>
                    <div className="mt-1 text-sm text-muted">{t.l}</div>
                    <div className="mt-0.5 text-xs text-muted2">{t.c}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 text-sm text-muted2">{nf(c.sent)} sent · {nf(c.suppressed)} on the suppression list</div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-ink2 p-6 leading-relaxed text-muted">
              <span className="font-semibold text-ivory">No emails sent yet.</span> Select leads, generate &amp; approve drafts, then send. Delivery, opens, clicks and replies appear here once the first emails go out.
              <div className="mt-2 text-[0.82rem] text-muted2">{nf(c.suppressed)} address(es) already on the permanent suppression list.</div>
            </div>
          )}

          <h2 className="mb-3 mt-9 text-[0.8rem] font-medium tracking-[0.14em] text-muted2">BY COUNTRY</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-muted2">
                  <th className="border-b border-line px-3 py-2 text-left font-medium">Country</th>
                  {["Leads", "Qualified", "Valid email", "Sent"].map((h) => (
                    <th key={h} className="border-b border-line px-3 py-2 text-right font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.byCountry.map((row: any) => (
                  <tr key={row.country} className="hover:bg-ivory/[0.02]">
                    <td className="border-b border-line px-3 py-2.5">{row.country}</td>
                    <td className="tabular border-b border-line px-3 py-2.5 text-right text-muted">{nf(row.leads)}</td>
                    <td className="tabular border-b border-line px-3 py-2.5 text-right text-muted">{nf(row.qualified)}</td>
                    <td className="tabular border-b border-line px-3 py-2.5 text-right text-muted">{nf(row.valid_email)}</td>
                    <td className="tabular border-b border-line px-3 py-2.5 text-right text-muted">{nf(row.sent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mb-3 mt-9 text-[0.8rem] font-medium tracking-[0.14em] text-muted2">FIT BREAKDOWN</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <tbody>
                {stats.tiers.map((t: any) => (
                  <tr key={t.fit_category} className="hover:bg-ivory/[0.02]">
                    <td className="border-b border-line px-3 py-2.5">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${chipFor(t.fit_category)}`}>
                        {CAT_LABEL[t.fit_category] ?? t.fit_category}
                      </span>
                    </td>
                    <td className="tabular border-b border-line px-3 py-2.5 text-right text-muted">{nf(t.n)}</td>
                    <td className="border-b border-line px-3 py-2.5">
                      <div className="w-40 overflow-hidden rounded bg-ink3">
                        <div className="h-[7px] bg-gold/85" style={{ width: `${Math.round((t.n / maxTier) * 100)}%` }} />
                      </div>
                    </td>
                    <td className="tabular border-b border-line px-3 py-2.5 text-right text-muted">{t.avg ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {view === "leads" && (
        <>
          <div className="mb-4 flex flex-wrap gap-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search business, city or email"
              className="min-w-[200px] flex-1 rounded-xl border border-line bg-ink2 px-4 py-2.5 outline-none focus:border-gold"
            />
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className="rounded-xl border border-line bg-ink2 px-4 py-2.5 outline-none focus:border-gold"
            >
              <option value="">All categories</option>
              {Object.entries(CAT_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ink2 px-4 py-3">
            <div className="text-sm text-muted">
              <span className="font-semibold text-ivory">{selected.size}</span> selected · {nf(leads.length)} shown
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setSelected(new Set())} className="rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition hover:text-ivory">Clear</button>
              <button onClick={markForSending} disabled={selected.size === 0}
                className="rounded-lg bg-gold px-4 py-1.5 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40">
                Mark {selected.size} for sending
              </button>
            </div>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-ink2 px-4 py-3 text-sm">
            <span className="text-muted">Export emails to Excel</span>
            <select aria-label="Which emails" value={exportScope} onChange={(e) => setExportScope(e.target.value)}
              className="rounded-lg border border-line bg-ink3 px-3 py-1.5 outline-none focus:border-gold">
              <option value="all">All valid emails</option>
              <option value="selected">Marked for sending</option>
              <option value="contacted">Already emailed</option>
              {stats?.byCountry?.filter((x: any) => x.country && x.valid_email > 0).map((x: any) => (
                <option key={x.country} value={`country:${x.country}`}>{x.country}</option>
              ))}
            </select>
            <a href={`/api/export?scope=${encodeURIComponent(exportScope)}`} download
              className="rounded-lg bg-gold px-4 py-1.5 font-semibold text-ink transition hover:brightness-105">Export</a>
          </div>
          {markMsg && <div className="mb-3 rounded-lg border border-good/40 bg-good/10 px-4 py-2 text-sm text-good">{markMsg}</div>}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-muted2">
                  <th className="border-b border-line px-3 py-2 text-left"><input type="checkbox" checked={allVisibleChecked} onChange={toggleAllVisible} /></th>
                  <th className="border-b border-line px-3 py-2 text-left font-medium">Business</th>
                  <th className="border-b border-line px-3 py-2 text-left font-medium">City</th>
                  <th className="border-b border-line px-3 py-2 text-right font-medium">Score</th>
                  <th className="border-b border-line px-3 py-2 text-left font-medium">Email</th>
                  <th className="border-b border-line px-3 py-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const id = Number(l.id);
                  return (
                    <tr key={l.id} className={`hover:bg-ivory/[0.02] ${selected.has(id) ? "bg-gold/[0.04]" : ""}`}>
                      <td className="border-b border-line px-3 py-2.5"><input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)} /></td>
                      <td className="border-b border-line px-3 py-2.5">
                        {l.business_name || <span className="text-muted2">(no name)</span>}
                        {l.email && <div className="text-[0.78rem] text-muted2">{l.email}</div>}
                      </td>
                      <td className="border-b border-line px-3 py-2.5">{l.city || ""}</td>
                      <td className="border-b border-line px-3 py-2.5 text-right">
                        <span className={`tabular rounded-md px-2 py-0.5 text-xs font-semibold ${chipFor(l.fit_category)}`}>{l.fit_score ?? "—"}</span>
                      </td>
                      <td className="border-b border-line px-3 py-2.5">
                        {l.email ? (
                          <span className={`rounded px-1.5 py-0.5 text-xs ${l.email_valid === "valid" ? "bg-good/15 text-good" : "bg-bad/15 text-bad"}`}>{l.email_valid || "—"}</span>
                        ) : (<span className="text-muted2">none</span>)}
                      </td>
                      <td className="border-b border-line px-3 py-2.5">
                        {l.do_not_contact ? (<span className="rounded px-1.5 py-0.5 text-xs bg-bad/15 text-bad">do not contact</span>)
                          : l.campaign_status && l.campaign_status !== "not_contacted" ? l.campaign_status
                          : (<span className="text-muted2">not contacted</span>)}
                      </td>
                    </tr>
                  );
                })}
                {leads.length === 0 && (<tr><td colSpan={6} className="px-3 py-6 text-muted2">No leads match that search.</td></tr>)}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}