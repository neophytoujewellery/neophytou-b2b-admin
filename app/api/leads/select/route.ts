import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const ids = Array.isArray(body.ids)
    ? body.ids.map((x: unknown) => Number(x)).filter((n: number) => Number.isFinite(n))
    : [];

  // Replace the current send list: mark the given ids, unmark all other qualified leads.
  await pool.query(
    `UPDATE leads SET send_selected = (id = ANY($1::bigint[])) WHERE fit_score >= 45`,
    [ids]
  );

  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM leads WHERE send_selected = true`);
  return NextResponse.json({ ok: true, marked: rows[0].n });
}