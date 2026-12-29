import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id, replied } = await req.json().catch(() => ({}));
  await pool.query(`UPDATE leads SET replied = $2 WHERE id = $1`, [Number(id), replied === true]);
  return NextResponse.json({ ok: true });
}
