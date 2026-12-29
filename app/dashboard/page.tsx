"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Notice, PageTitle, nf, plural, td, th } from "./ui";

type Stats = {
  funnel: { discovered: number; qualified: number; validEmail: number; eligible: number; fineDiamond: number };
  campaign: { sent: number; opened: number; replied: number };
  rates: { delivery: number; open: number; click: number; reply: number; bounce: number };
  todo: { applications: number; toApprove: number; toSend: number };
  byCountry: { country: string; leads: number; qualified: number; valid_email: number; sent: number }[];
};

export default function Overview() {
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/stats").then((r) => {
      if (r.status === 401) location.href = "/login";
      return r.ok ? r.json() : Promise.reject();
    }).then(setS).catch(() => setErr("The numbers could not be loaded. Refresh the page."));
  }, []);

  const todo = s ? [
    { n: s.todo.applications, t: `${plural(s.todo.applications, "new application")} to answer`, href: "/dashboard/applications" },
    { n: s.todo.toApprove, t: `${plural(s.todo.toApprove, "email")} waiting for your approval`, href: "/dashboard/review" },
    { n: s.todo.toSend, t: `${plural(s.todo.toSend, "approved email")} ready to send`, href: "/dashboard/review" },
  ].filter((x) => x.n > 0) : [];

  return (
    <main className="mx-auto max-w-[1000px] px-5 py-8 md:px-8">
      <PageTitle title="Overview" />
      {err && <Notice tone="bad">{err}</Notice>}
      {!s ? !err && <p className="text-muted">Loading…</p> : (
        <>
          <section className="mb-9 rounded-2xl border border-gold/25 bg-ink2 p-5">
            <h2 className="mb-3 font-medium">To do</h2>
            {todo.length === 0 ? (
              <p className="text-sm text-muted">Nothing is waiting. <Link href="/dashboard/leads" className="text-gold hover:underline">Choose shops to email</Link></p>
            ) : (
              <ul className="flex flex-col gap-2">
                {todo.map((x) => (
                  <li key={x.t}>
                    <Link href={x.href} className="flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-3 text-sm transition hover:border-gold">
                      {x.t}<span className="text-gold">Open</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <h2 className="mb-3 font-display text-xl">Shops</h2>
          <dl className="mb-9 grid grid-cols-2 gap-3 md:grid-cols-4">
            {([["Shops found", s.funnel.discovered], ["Good match for us", s.funnel.qualified], ["Top match (fine diamonds)", s.funnel.fineDiamond], ["Working email", s.funnel.validEmail]] as const).map(([l, v]) => (
              <div key={l} className="flex flex-col-reverse rounded-xl border border-line bg-ink2 p-4">
                <dt className="mt-1 text-sm text-muted">{l}</dt>
                <dd className="font-display tabular text-3xl font-semibold">{nf(v)}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mb-3 font-display text-xl">Emails to shops</h2>
          {s.campaign.sent === 0 ? <p className="mb-9 text-sm text-muted">No emails sent to shops yet.</p> : (
            <dl className="mb-9 grid grid-cols-2 gap-3 md:grid-cols-4">
              {([["Sent", nf(s.campaign.sent)], ["Delivered", `${s.rates.delivery}%`], ["Opened", `${s.rates.open}%`], ["Replied", `${s.rates.reply}%`]] as const).map(([l, v]) => (
                <div key={l} className="flex flex-col-reverse rounded-xl border border-line bg-ink2 p-4">
                  <dt className="mt-1 text-sm text-muted">{l}</dt>
                  <dd className="font-display tabular text-3xl font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          <h2 className="mb-3 font-display text-xl">By country</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr><th className={th}>Country</th>{["Shops found", "Good match", "Working email", "Emailed"].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}</tr></thead>
              <tbody>
                {s.byCountry.filter((c) => c.country).map((c) => (
                  <tr key={c.country}>
                    <td className={td}>{c.country}</td>
                    {[c.leads, c.qualified, c.valid_email, c.sent].map((v, i) => <td key={i} className={`${td} tabular text-right text-muted`}>{nf(v)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
