import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id, status } = await req.json().catch(() => ({}));
  if (!["pending", "approved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "invalid status" }, { status: 400 });
  }
  await pool.query(
    `UPDATE leads SET application_status = $1 WHERE id = $2 AND source = 'inbound_application'`,
    [status, Number(id)]
  );
  return NextResponse.json({ ok: true });
}