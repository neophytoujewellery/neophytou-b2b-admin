import { NextResponse } from "next/server";
import { z } from "zod";
import { currentAdmin } from "@/lib/session";
import { listAdmins, createAdmin } from "@/lib/admins";

export const runtime = "nodejs";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await listAdmins());
}

const schema = z.object({ email: z.string().email(), password: z.string().min(8) });

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email and a password of at least 8 characters." }, { status: 400 });
  }

  const admin = await createAdmin(parsed.data.email, parsed.data.password);
  if (!admin) return NextResponse.json({ error: "An admin with that email already exists." }, { status: 409 });

  return NextResponse.json({ ok: true, admin });
}