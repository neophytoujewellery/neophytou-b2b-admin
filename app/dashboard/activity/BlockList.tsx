"use client";

import { useMemo, useState } from "react";
import { fileText, findEmails } from "@/lib/addresses";
import { Notice, card, danger, field, plural, post, useConfirm } from "../ui";

const MAX = 5000;
const some = (list: string[]) => list.slice(0, 5).join(", ") + (list.length > 5 ? ` and ${list.length - 5} more` : "");

export default function BlockList({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { ask, dialog } = useConfirm();
  const { good, wrong } = useMemo(() => findEmails(text), [text]);

  async function addFile(file: File) {
    setMsg(null);
    try {
      const found = findEmails(await fileText(file.name, await file.arrayBuffer()));
      if (!found.good.length) { setMsg({ tone: "bad", text: `No email addresses were found in ${file.name}.` }); return; }
      setText((t) => [...new Set([...t.split("\n").filter((x) => x.trim()), ...found.good, ...found.wrong])].join("\n"));
    } catch {
      setMsg({ tone: "bad", text: `${file.name} could not be read. In Excel, save it as .xlsx or .csv without a password, then try again.` });
    }
  }

  async function block() {
    const n = plural(good.length, "address", "addresses");
    const ok = await ask({
      title: `Block ${n}?`,
      text: `${some(good)}\n\nThey will never get another email from this website, and you cannot undo it here. Make sure the list has only people who unsubscribed, not all your contacts.`,
      yes: `Block ${n}`, bad: true,
    });
    if (ok !== "yes") return;
    setBusy(true); setMsg(null);
    const res = await post("/api/block", { emails: good }).catch(() => null);
    const d = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok || !d) { setMsg({ tone: "bad", text: "The addresses could not be blocked. Please try again." }); return; }
    setText("");
    setMsg({ tone: "good", text: `${plural(d.added, "address", "addresses")} blocked.${d.already ? ` ${d.already} already blocked before.` : ""}` });
    onDone();
  }

  return (
    <section className={`${card} mb-5`}>
      {dialog}
      <h3 className="font-medium">Block more addresses</h3>
      <p className="mb-3 mt-1 text-sm text-muted">For people who unsubscribed somewhere else, for example in a Brevo campaign.</p>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <label className="mb-3 block text-sm text-muted">Add an Excel or CSV file
        <input type="file" accept=".xlsx,.csv,.txt" disabled={busy} className="mt-1 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-ink3 file:px-4 file:py-2 file:text-ivory"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void addFile(f); }} />
      </label>
      <textarea aria-label="Addresses to block" placeholder="Or type the addresses here, one per line" className={`${field} h-24 resize-y leading-relaxed`} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} />
      {wrong.length > 0 && <p className="mt-2 text-sm text-bad">Not a correct email address, will be skipped: {some(wrong)}</p>}
      {good.length > MAX && <p className="mt-2 text-sm text-bad">Please block at most {MAX} addresses at a time.</p>}
      <button className={`${danger} mt-3`} disabled={busy || !good.length || good.length > MAX} onClick={block}>{busy ? "Working…" : `Block ${plural(good.length, "address", "addresses")}`}</button>
    </section>
  );
}
