"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageTitle, Notice, card, field, ghost, gold, nf, plural, post, td, th } from "../ui";

const LIMIT = 300;
const QUALITY: Record<string, string> = { fine_diamond: "Fine diamond", mid_jewellery: "Mid-range jewellery" };

type Shop = {
  id: string; business_name: string | null; city: string | null; country: string | null; fit_score: number; fit_category: string;
  email: string | null; email_valid: string | null; campaign_status: string | null; do_not_contact: boolean;
};

function state(s: Shop) {
  if (s.do_not_contact) return { t: "Do not contact", c: "text-bad" };
  if (s.email_valid !== "valid") return { t: "No working email", c: "text-muted2" };
  if (s.campaign_status && s.campaign_status !== "not_contacted") return { t: "Already emailed", c: "text-good" };
  return { t: "Not emailed yet", c: "text-muted" };
}
const canPick = (s: Shop) => !s.do_not_contact && s.email_valid === "valid";

export default function Shops() {
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const [cat, setCat] = useState("");
  const [emailOnly, setEmailOnly] = useState(true);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [saved, setSaved] = useState<string | null>(null); // null until the saved list has loaded
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [exportScope, setExportScope] = useState("all");

  const key = (s: Set<number>) => [...s].sort((a, b) => a - b).join();

  useEffect(() => {
    fetch("/api/leads/select").then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
      const s = new Set<number>(d.ids); setPicked(s); setSaved(key(s));
    }).catch(() => setMsg({ tone: "bad", text: "Your saved list could not be loaded. Refresh the page." }));
    fetch("/api/stats").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d) setCountries(d.byCountry.filter((c: { country: string; valid_email: number }) => c.country && c.valid_email > 0).map((c: { country: string }) => c.country));
    });
  }, []);

  const load = useCallback(async (signal: AbortSignal) => {
    const params = new URLSearchParams({ search: q, category: cat, country, email: emailOnly ? "1" : "", limit: String(LIMIT) });
    try {
      const res = await fetch(`/api/leads?${params}`, { signal });
      if (res.ok) setShops(await res.json());
    } catch { /* replaced by a newer search */ }
  }, [q, cat, country, emailOnly]);

  useEffect(() => {
    const c = new AbortController();
    const t = setTimeout(() => void load(c.signal), 250);
    return () => { clearTimeout(t); c.abort(); };
  }, [load]);

  const list = shops ?? [];
  const pickable = list.filter(canPick);
  const allPicked = pickable.length > 0 && pickable.every((s) => picked.has(Number(s.id)));
  const changed = saved !== null && key(picked) !== saved;

  const toggle = (id: number) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const toggleAll = () => setPicked((s) => {
    const n = new Set(s);
    pickable.forEach((x) => (allPicked ? n.delete(Number(x.id)) : n.add(Number(x.id))));
    return n;
  });

  async function save() {
    setBusy(true); setMsg(null);
    const res = await post("/api/leads/select", { ids: [...picked] }).catch(() => null);
    setBusy(false);
    if (res?.ok) { setSaved(key(picked)); setMsg({ tone: "good", text: `Saved. ${plural(picked.size, "shop")} on your list.` }); }
    else setMsg({ tone: "bad", text: "Your list was not saved. Please try again." });
  }

  return (
    <main className="mx-auto max-w-[1060px] px-5 py-8 md:px-8">
      <PageTitle title="Choose shops">Tick the shops you want to email, then save your list. Nothing is sent from this page.</PageTitle>

      <div className="mb-3 flex flex-wrap gap-2">
        <input aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city or email" className={`${field} min-w-[200px] flex-1`} />
        <select aria-label="Country" value={country} onChange={(e) => setCountry(e.target.value)} className={`${field} max-w-[190px]`}>
          <option value="">All countries</option>
          {countries.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Quality" value={cat} onChange={(e) => setCat(e.target.value)} className={`${field} max-w-[210px]`}>
          <option value="">All types</option>
          {Object.entries(QUALITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <label className="mb-4 flex w-fit items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={emailOnly} onChange={(e) => setEmailOnly(e.target.checked)} />
        Only show shops with a working email
      </label>

      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ink2 px-4 py-3">
        <div className="text-sm text-muted">
          <span className="font-semibold text-ivory">{nf(picked.size)}</span> chosen
          {changed && <span className="text-gold"> · not saved yet</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={ghost} disabled={picked.size === 0 || busy} onClick={() => setPicked(new Set())}>Clear</button>
          <button className={changed || !saved ? gold : ghost} disabled={!changed || busy} onClick={save}>{busy ? "Saving…" : changed ? "Save my list" : "Saved"}</button>
          {Boolean(saved) && !changed && <Link href="/dashboard/review" className={gold}>Next: write the emails</Link>}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr>
              <th className={th}><input type="checkbox" aria-label="Choose all shown" checked={allPicked} disabled={saved === null} onChange={toggleAll} /></th>
              <th className={th}>Shop</th><th className={th}>City</th><th className={th}>Match (out of 100)</th><th className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const id = Number(s.id), st = state(s);
              return (
                <tr key={s.id} className={picked.has(id) ? "bg-gold/[0.05]" : ""}>
                  <td className={td}><input type="checkbox" aria-label={`Choose ${s.business_name ?? s.email}`} checked={picked.has(id)} disabled={saved === null || (!canPick(s) && !picked.has(id))} onChange={() => toggle(id)} /></td>
                  <td className={td}>{s.business_name || "(no name)"}{s.email && <div className="text-xs text-muted2">{s.email}</div>}</td>
                  <td className={td}>{[s.city, s.country].filter(Boolean).join(", ")}</td>
                  <td className={`${td} tabular`}>{s.fit_score}<div className="text-xs text-muted2">{QUALITY[s.fit_category] ?? "Other"}</div></td>
                  <td className={`${td} ${st.c}`}>{st.t}</td>
                </tr>
              );
            })}
            {list.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-muted2">{shops ? "No shops match this search." : "Loading…"}</td></tr>}
          </tbody>
        </table>
      </div>
      {list.length >= LIMIT && <p className="mt-3 text-sm text-muted2">Showing the best {LIMIT} matches. Use the search or a country to see others.</p>}

      <section className={`${card} mt-8`}>
        <h2 className="font-medium">Export emails for Excel or Brevo</h2>
        <p className="mb-3 mt-1 text-sm text-muted">Anyone who unsubscribed is left out. The same file works in Excel and in Brevo.</p>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Which emails" value={exportScope} onChange={(e) => setExportScope(e.target.value)} className={`${field} max-w-[240px]`}>
            <option value="all">All emails</option>
            <option value="selected">My saved list</option>
            <option value="partners">Approved partners</option>
            <option value="contacted">Shops already emailed</option>
            {countries.map((c) => <option key={c} value={`country:${c}`}>{c}</option>)}
          </select>
          <a href={`/api/export?scope=${encodeURIComponent(exportScope)}`} download className={gold}>Export</a>
        </div>
      </section>
    </main>
  );
}
