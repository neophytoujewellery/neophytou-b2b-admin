import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { rows } = await pool.query(
    `SELECT id, business_name, city, email, email_valid, draft_subject, draft_body, draft_status
     FROM leads WHERE send_selected = true ORDER BY fit_score DESC`
  );
  return NextResponse.json(rows);
}