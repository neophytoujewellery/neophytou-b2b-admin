import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCOPES: Record<string, string> = {
  all: "true",
  selected: "send_selected = true",
  contacted: "emails_sent > 0",
  partners: "application_status = 'approved'",
};
// Heading in the file -> column. EMAIL and FIRSTNAME are the names Brevo uses for its own contact fields.
const COLUMNS: Record<string, string> = {
  EMAIL: "email", FIRSTNAME: "contact_name", COMPANY: "business_name", COUNTRY: "country", CITY: "city", TYPE: "fit_category", MATCH: "fit_score",
};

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
    `SELECT * FROM (
       SELECT DISTINCT ON (lower(trim(email))) id, lower(trim(email)) AS email, contact_name, business_name, country, city, fit_category, fit_score
       FROM leads
       WHERE email IS NOT NULL
         AND (email_valid = 'valid' OR (application_status = 'approved' AND email_valid IS DISTINCT FROM 'invalid'))
         AND ${country === null ? SCOPES[scope] : "country = $1"}
       ORDER BY lower(trim(email)), fit_score DESC NULLS LAST) x
     WHERE NOT EXISTS (SELECT 1 FROM leads l WHERE lower(trim(l.email)) = x.email
                       AND (l.do_not_contact = true OR l.unsubscribed = true OR l.bounced = true))
       AND NOT EXISTS (SELECT 1 FROM suppression s WHERE lower(s.email) = x.email)
     ORDER BY country, fit_score DESC NULLS LAST, id`,
    country === null ? [] : [country]
  );

  const csv = "\uFEFF" + [Object.keys(COLUMNS).join(","), ...rows.map((r) => Object.values(COLUMNS).map((c) => cell(r[c])).join(","))].join("\r\n");
  const name = (country ?? scope).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="neophytou-emails-${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
