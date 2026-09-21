import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const offset = Math.max(0, Number(url.searchParams.get("offset") || 0));
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 10)));

  const { rows } = await pool.query(
    `SELECT id, type, status, exit_code, created_at, finished_at
     FROM jobs ORDER BY id DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  const total = (await pool.query(`SELECT count(*)::int AS n FROM jobs`)).rows[0].n;
  return NextResponse.json({ jobs: rows, total });
}