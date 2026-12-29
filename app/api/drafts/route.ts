import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";
import { SENDABLE } from "@/lib/campaign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { rows: drafts } = await pool.query(
    `SELECT id, business_name, city, country, email, draft_subject, draft_body, draft_status
     FROM leads WHERE ${SENDABLE} ORDER BY fit_score DESC NULLS LAST, id`
  );
  const { rows } = await pool.query(
    `SELECT count(*)::int AS chosen, count(*) FILTER (WHERE emails_sent > 0)::int AS sent FROM leads WHERE send_selected = true`
  );
  return NextResponse.json({ drafts, chosen: rows[0].chosen, alreadySent: rows[0].sent });
}
