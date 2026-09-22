import Link from "next/link";

export default function Home() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-6 text-center">
      <div
        className="pointer-events-none fixed inset-0"
        style={{ background: "radial-gradient(75vw 60vh at 50% -15%, rgba(200,169,106,.10), transparent 70%)" }}
      />

      <div className="relative z-10 max-w-xl">
        <div className="mb-7 text-[0.7rem] tracking-[0.34em] text-muted2">MAISON DE HAUTE JOAILLERIE</div>

        <h1 className="font-display text-6xl font-normal leading-[1.05] text-ivory">Neophytou</h1>

        <div className="mx-auto mt-7 h-px w-16 bg-gold/40" />

        <p className="mx-auto mt-7 max-w-md text-[1.05rem] leading-relaxed text-muted">
          Fine jewellery, crafted for the houses that sell it. A wholesale partnership for boutiques with a discerning clientele.
        </p>

        <div className="mt-12 flex items-center justify-center gap-4">
          <Link
                        href="https://b2b.neophytoujewellery.com"

            className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-medium tracking-wide text-ink transition hover:brightness-[1.07]"
          >
            Become a partner
          </Link>
    <Link
  href="/login"
  className="inline-flex items-center rounded-full border border-gold/50 bg-gold/10 px-6 py-3 text-sm font-medium tracking-wide text-gold transition hover:bg-gold/20 hover:border-gold"
>
  Staff sign in
</Link>
        </div>
      </div>

      <div className="fixed bottom-6 text-[0.68rem] tracking-[0.2em] text-muted2">EST. NEOPHYTOU · WHOLESALE ATELIER</div>
    </main>
  );
}