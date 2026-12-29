import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  await pool.query(`DELETE FROM leads WHERE id = $1 AND source = 'inbound_application'`, [Number(id)]);
  return NextResponse.json({ ok: true });
}
