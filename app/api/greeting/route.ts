import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { checkTyped, greetingCounts } from "@/lib/greeting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const occasion = (new URL(req.url).searchParams.get("occasion") || "").trim();
  return NextResponse.json(await greetingCounts(occasion));
}

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { occasion, emails } = await req.json().catch(() => ({}));
  const list = Array.isArray(emails) ? emails.slice(0, 5000).map((e) => String(e).trim().toLowerCase()) : [];
  return NextResponse.json(await checkTyped(String(occasion || "").trim(), list));
}
