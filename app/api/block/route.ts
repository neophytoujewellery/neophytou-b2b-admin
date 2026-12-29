import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";
import { isEmail } from "@/lib/addresses";

export const runtime = "nodejs";

/** Blocks addresses that unsubscribed somewhere else, such as in a Brevo campaign. */
export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const list = Array.isArray(body.emails) ? body.emails.map((e: unknown) => String(e).trim().toLowerCase()) : [];
  const emails = [...new Set<string>(list)].filter(isEmail);
  if (!emails.length || emails.length > 5000) return NextResponse.json({ error: "Give 1 to 5000 email addresses." }, { status: 400 });

  // One statement, so either everything is blocked or nothing is.
  const { rows } = await pool.query(
    `WITH added AS (
       INSERT INTO suppression (email, reason, source)
       SELECT e, 'unsubscribe', 'dashboard' FROM unnest($1::text[]) AS e
       ON CONFLICT (email) DO NOTHING RETURNING email),
     flagged AS (
       UPDATE leads SET do_not_contact = true, unsubscribed = true WHERE lower(trim(email)) = ANY($1::text[]))
     SELECT count(*)::int AS n FROM added`,
    [emails]
  );
  return NextResponse.json({ added: rows[0].n, already: emails.length - rows[0].n });
}
