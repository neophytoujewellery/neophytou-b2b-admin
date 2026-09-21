import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { backend } from "@/lib/control";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const res = await backend(`/jobs/${encodeURIComponent(id)}`);
    return NextResponse.json(await res.json(), { status: res.status });
  } catch {
    return NextResponse.json({ error: "Control API is not reachable. Is it running?" }, { status: 502 });
  }
}