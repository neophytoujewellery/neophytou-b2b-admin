"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", exact: true },
  { href: "/dashboard/controls", label: "Controls" },
  { href: "/dashboard/review", label: "Review" },
  { href: "/dashboard/greeting", label: "Greeting" },
  { href: "/dashboard/applications", label: "Applications" },
  { href: "/dashboard/activity", label: "Activity" },
  { href: "/dashboard/settings", label: "Settings" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (l: (typeof LINKS)[number]) =>
    l.exact ? pathname === l.href : pathname.startsWith(l.href);

  const linkClass = (active: boolean) =>
    `rounded-lg px-3 py-2 text-left text-sm transition ${active ? "bg-ink3 text-gold" : "text-muted hover:text-ivory"}`;

  const nav = (
    <>
      <div className="mb-8">
        <div className="font-display text-2xl font-semibold text-gold">Neophytou</div>
        <div className="mt-2 text-[0.66rem] tracking-[0.22em] text-muted2">TRADE DESK</div>
      </div>
      <nav className="flex flex-col gap-0.5">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={linkClass(isActive(l))}>
            {l.label}
          </Link>
        ))}
      </nav>
      <a href="/api/logout" className="mt-auto rounded-lg border-t border-line px-3 pt-4 text-sm text-muted2 transition hover:text-bad">
        Sign out
      </a>
    </>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="flex items-center justify-between border-b border-line px-5 py-3 md:hidden">
        <span className="font-display text-lg font-semibold text-gold">Neophytou</span>
        <button onClick={() => setOpen(true)} className="rounded-lg border border-line p-2 text-ivory" aria-label="Menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </div>

      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 flex-col border-r border-line p-6 md:flex">
        {nav}
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-64 flex-col border-r border-line bg-ink p-6">
            <button onClick={() => setOpen(false)} className="mb-4 self-end text-muted2 hover:text-ivory" aria-label="Close">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M6 18L18 6" /></svg>
            </button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}