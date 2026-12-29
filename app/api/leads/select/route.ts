import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { rows } = await pool.query(`SELECT id FROM leads WHERE send_selected = true`);
  return NextResponse.json({ ids: rows.map((r) => Number(r.id)) });
}

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body.ids)) return NextResponse.json({ error: "ids required" }, { status: 400 });
  const ids = body.ids.map((x: unknown) => Number(x)).filter((n: number) => Number.isFinite(n));

  // Replace the current list: choose the given shops, un-choose all others.
  await pool.query(`UPDATE leads SET send_selected = (id = ANY($1::bigint[])) WHERE fit_score >= 45 OR send_selected = true`, [ids]);

  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM leads WHERE send_selected = true`);
  return NextResponse.json({ ok: true, marked: rows[0].n });
}
