import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminByEmail, verifyPassword } from "@/lib/admins";
import { sign, COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export async function POST(req: Request) {
  const form = await req.formData();
  const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return NextResponse.redirect(new URL("/login?error=1", req.url), { status: 303 });

  const admin = await getAdminByEmail(parsed.data.email);
  if (!admin || !verifyPassword(parsed.data.password, admin.password_hash)) {
    return NextResponse.redirect(new URL("/login?error=1", req.url), { status: 303 });
  }

  const token = await sign({ sub: admin.id, email: admin.email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  const res = NextResponse.redirect(new URL("/dashboard", req.url), { status: 303 });
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  return res;
}