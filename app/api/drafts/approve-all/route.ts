import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const status = body.approved === false ? "generated" : "approved";

  await pool.query(
    `UPDATE leads SET draft_status = $1, draft_at = now()
     WHERE send_selected = true AND email_valid = 'valid' AND draft_body IS NOT NULL`,
    [status]
  );

  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM leads WHERE send_selected = true AND draft_status = 'approved'`
  );
  return NextResponse.json({ ok: true, approved: rows[0].n });
}