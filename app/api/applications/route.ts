import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { rows } = await pool.query(
    `SELECT id, business_name, contact_name, email, email_valid, website, country, city, notes,
            application_status, applied_at
     FROM leads WHERE source = 'inbound_application'
     ORDER BY applied_at DESC NULLS LAST, id DESC`
  );
  return NextResponse.json(rows);
}