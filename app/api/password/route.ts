import { NextResponse } from "next/server";
import { z } from "zod";
import { currentAdmin } from "@/lib/session";
import { getAdminById, verifyPassword, updatePassword } from "@/lib/admins";

export const runtime = "nodejs";

const schema = z.object({ current: z.string().min(1), next: z.string().min(8) });

export async function POST(req: Request) {
  const session = await currentAdmin();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });

  const admin = await getAdminById(session.sub);
  if (!admin || !verifyPassword(parsed.data.current, admin.password_hash)) {
    return NextResponse.json({ error: "Your current password is not correct." }, { status: 400 });
  }

  await updatePassword(session.sub, parsed.data.next);
  return NextResponse.json({ ok: true });
}