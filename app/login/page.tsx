import { countAdmins } from "@/lib/admins";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const isSetup = (await countAdmins()) === 0;

  const field =
    "w-full rounded-xl border border-line bg-ink2 px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-6">
      <div
        className="pointer-events-none fixed inset-0"
        style={{ background: "radial-gradient(60vw 60vh at 50% -10%, rgba(200,169,106,.14), transparent 70%)" }}
      />
      <div className="relative z-10 w-full max-w-[380px] text-center">
        <div className="font-display text-4xl font-medium text-gold">Neophytou</div>
        <div className="mt-2 mb-9 text-[0.8rem] tracking-[0.18em] text-muted">TRADE DESK</div>

        {isSetup ? (
          <>
            <p className="mb-5 text-sm text-muted">Create the first admin account to get started.</p>
            <form method="POST" action="/api/setup" className="flex flex-col gap-3">
              <input type="email" name="email" placeholder="Email" required autoFocus className={field} />
              <input type="password" name="password" placeholder="Password (8+ characters)" required minLength={8} className={field} />
              <button type="submit" className="rounded-xl bg-gold px-4 py-3 font-semibold text-ink transition hover:brightness-105">
                Create admin
              </button>
              <div className="min-h-[1.2rem] text-sm text-bad">
                {error === "setup" ? "Enter a valid email and a password of at least 8 characters." : ""}
              </div>
            </form>
          </>
        ) : (
          <form method="POST" action="/api/login" className="flex flex-col gap-3">
            <input type="email" name="email" placeholder="Email" required autoFocus autoComplete="username" className={field} />
            <input type="password" name="password" placeholder="Password" required autoComplete="current-password" className={field} />
            <button type="submit" className="rounded-xl bg-gold px-4 py-3 font-semibold text-ink transition hover:brightness-105">
              Sign in
            </button>
            <div className="min-h-[1.2rem] text-sm text-bad">
              {error === "1" ? "That email or password is not correct." : ""}
            </div>
          </form>
        )}
      </div>
      <div className="fixed bottom-5 text-[0.72rem] tracking-[0.12em] text-muted2">Wholesale lead intelligence</div>
    </main>
  );
}