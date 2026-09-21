import { NextResponse } from "next/server";
import { z } from "zod";
import { countAdmins, createAdmin } from "@/lib/admins";
import { sign, COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

const schema = z.object({ email: z.string().email(), password: z.string().min(8) });

export async function POST(req: Request) {
  // First-admin bootstrap only. Once an admin exists, this does nothing.
  if ((await countAdmins()) > 0) {
    return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
  }

  const form = await req.formData();
  const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return NextResponse.redirect(new URL("/login?error=setup", req.url), { status: 303 });

  const admin = await createAdmin(parsed.data.email, parsed.data.password);
  if (!admin) return NextResponse.redirect(new URL("/login?error=setup", req.url), { status: 303 });

  const token = await sign({ sub: admin.id, email: admin.email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  const res = NextResponse.redirect(new URL("/dashboard", req.url), { status: 303 });
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  return res;
}