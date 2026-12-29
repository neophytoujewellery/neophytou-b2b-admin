"use client";

import { useRef } from "react";
import { PageTitle, card } from "../ui";
import { CHAPTERS } from "./chapters";

const QUESTIONS = [
  ["Which address are the emails sent from?", "b2b@neophytoujewellery.com, with the name Neophytou Jewellery."],
  ["Can a shop get the same greeting twice?", "No. Each address gets one email per occasion, even if you press Send again."],
  ["What happens when someone unsubscribes?", "The address is blocked and gets no more emails. You can see blocked addresses at the bottom of Results."],
  ["How do I send to my own list?", "Open Greeting and choose My own list. Type or paste the addresses, or add an Excel (.xlsx) or CSV file."],
  ["How do I export the emails?", "Open Choose shops, go to the bottom of the page, choose which emails you want and press Export. The file opens in Excel."],
  ["Can I send from Brevo instead?", "Yes. Export the emails here. In Brevo, open Contacts, choose Import contacts and upload the file. Match EMAIL to the email field. Then create a campaign for that list. People who unsubscribe from a Brevo campaign are blocked only in Brevo. To block them here too, open Results and add them under Block more addresses."],
  ["Where do I see the replies?", "In your normal mailbox. When a shop replies, tick Replied next to it in Results, so it gets no reminder."],
  ["An email did not arrive. What now?", "Look in Promotions and Spam first. If it is not there, open Details under the button you pressed to see the problem."],
];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Help() {
  const video = useRef<HTMLVideoElement>(null);
  const go = (t: number) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = t;
    void v.play().catch(() => {});
    v.scrollIntoView({ block: "nearest" });
  };
  return (
    <main className="mx-auto max-w-[900px] px-5 py-8 md:px-8">
      <PageTitle title="Help">Watch the whole video, or press the part you need.</PageTitle>
      <video ref={video} controls playsInline preload="metadata" poster="/dashboard/how-to.jpg" src="/dashboard/how-to.mp4" className="aspect-video w-full rounded-2xl border border-line bg-black" />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {CHAPTERS.map((c) => (
          <button key={c.t} onClick={() => go(c.t)} className="flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-2.5 text-left text-sm transition hover:border-gold">
            {c.title}<span className="tabular text-gold">{clock(c.t)}</span>
          </button>
        ))}
      </div>
      <h2 className="mb-3 mt-10 font-display text-xl">Common questions</h2>
      <div className={card}>
        {QUESTIONS.map(([q, a]) => (
          <details key={q} className="border-b border-line py-3 last:border-0">
            <summary className="cursor-pointer text-sm font-medium">{q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
