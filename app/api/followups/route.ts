import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { followupsDue } from "@/lib/campaign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await followupsDue());
}
