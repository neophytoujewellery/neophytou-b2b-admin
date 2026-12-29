import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCOPES: Record<string, string> = {
  all: "true",
  selected: "send_selected = true",
  contacted: "emails_sent > 0",
};
const COLUMNS = ["business_name", "contact_name", "email", "country", "city", "fit_category", "fit_score"];

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop Excel treating scraped text as a formula
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const scope = new URL(req.url).searchParams.get("scope") || "all";
  const country = scope.startsWith("country:") ? scope.slice(8) : null;
  if (country === null && !SCOPES[scope]) return NextResponse.json({ error: "unknown list" }, { status: 400 });

  const { rows } = await pool.query(
    `SELECT ${COLUMNS.join(", ")} FROM leads l
     WHERE email IS NOT NULL AND email_valid = 'valid'
       AND do_not_contact IS NOT TRUE AND unsubscribed IS NOT TRUE AND bounced IS NOT TRUE
       AND NOT EXISTS (SELECT 1 FROM suppression s WHERE lower(s.email) = lower(l.email))
       AND ${country === null ? SCOPES[scope] : "country = $1"}
     ORDER BY country, fit_score DESC NULLS LAST, id`,
    country === null ? [] : [country]
  );

  const csv = "\uFEFF" + [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n");
  const name = (country ?? scope).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="neophytou-emails-${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
