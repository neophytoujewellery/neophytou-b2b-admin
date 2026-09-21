import { verifyUnsub, decodeEmail } from "@/lib/unsub";

export const dynamic = "force-dynamic";

export default async function Unsubscribe({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; t?: string; done?: string }>;
}) {
  const { e, t, done } = await searchParams;
  const email = e ? decodeEmail(e) : "";
  const valid = e && t ? await verifyUnsub(email, t) : false;

  const shell = (children: React.ReactNode) => (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-6 text-center">
      <div className="pointer-events-none fixed inset-0"
        style={{ background: "radial-gradient(70vw 60vh at 50% -10%, rgba(200,169,106,.10), transparent 70%)" }} />
      <div className="relative z-10 max-w-md">
        <div className="font-display text-3xl font-medium text-gold">Neophytou</div>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );

  if (done) {
    return shell(
      <>
        <h1 className="font-display text-2xl">You’ve been unsubscribed</h1>
        <p className="mt-3 text-muted">You will no longer receive emails from us. Thank you.</p>
      </>
    );
  }

  if (!valid) {
    return shell(
      <>
        <h1 className="font-display text-2xl">Invalid link</h1>
        <p className="mt-3 text-muted">This unsubscribe link is not valid or has expired.</p>
      </>
    );
  }

  return shell(
    <>
      <h1 className="font-display text-2xl">Unsubscribe</h1>
      <p className="mt-3 text-muted">
        Confirm you no longer wish to receive emails at <span className="text-ivory">{email}</span>.
      </p>
      <form method="POST" action="/api/unsubscribe" className="mt-6">
        <input type="hidden" name="e" value={e} />
        <input type="hidden" name="t" value={t} />
        <button type="submit" className="rounded-full bg-gold px-7 py-3 text-sm font-semibold text-ink transition hover:brightness-105">
          Unsubscribe me
        </button>
      </form>
    </>
  );
}