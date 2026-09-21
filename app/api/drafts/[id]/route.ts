import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));

  const subject = body.subject !== undefined ? String(body.subject).slice(0, 300) : null;
  const draftBody = body.body !== undefined ? String(body.body).slice(0, 6000) : null;
  const status = body.approved === true ? "approved" : body.approved === false ? "generated" : null;

  await pool.query(
    `UPDATE leads SET
       draft_subject = COALESCE($2, draft_subject),
       draft_body    = COALESCE($3, draft_body),
       draft_status  = COALESCE($4, draft_status),
       draft_at      = now()
     WHERE id = $1`,
    [Number(id), subject, draftBody, status]
  );

  return NextResponse.json({ ok: true });
}