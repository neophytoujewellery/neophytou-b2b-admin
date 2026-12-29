import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { greetingCounts } from "@/lib/greeting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const occasion = (new URL(req.url).searchParams.get("occasion") || "").trim();
  return NextResponse.json(await greetingCounts(occasion));
}
