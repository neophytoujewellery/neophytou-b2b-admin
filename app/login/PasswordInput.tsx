"use client";

import { useState } from "react";

export default function PasswordInput({
  placeholder,
  minLength,
}: {
  placeholder: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        name="password"
        placeholder={placeholder}
        required
        minLength={minLength}
        autoComplete="current-password"
        className="w-full rounded-xl border border-line bg-ink2 px-4 py-3 pr-12 text-ivory outline-none focus:border-gold"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted2 transition hover:text-ivory"
        aria-label={show ? "Hide password" : "Show password"}
        tabIndex={-1}
      >
        {show ? (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
            <path d="M9.4 5.2A9.5 9.5 0 0112 5c5 0 9 4 10 7a12.8 12.8 0 01-2.4 3.4M6.2 6.6A12.7 12.7 0 002 12c1 3 5 7 10 7 1.2 0 2.3-.2 3.3-.6" />
          </svg>
        ) : (
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}