import { NextResponse } from "next/server";
import { getLeads } from "@/lib/stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const rows = await getLeads({
      search: url.searchParams.get("search") || "",
      category: url.searchParams.get("category") || "",
      country: url.searchParams.get("country") || "",
      emailOnly: url.searchParams.get("email") === "1",
      limit: Number(url.searchParams.get("limit") || 200),
    });
    return NextResponse.json(rows);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}