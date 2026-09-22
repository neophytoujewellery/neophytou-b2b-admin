import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/session";
import { backend } from "@/lib/control";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    const res = await backend("/application/status", { method: "POST", body: JSON.stringify(body) });
    return NextResponse.json(await res.json(), { status: res.status });
  } catch {
    return NextResponse.json({ error: "Control API is not reachable. Is it running?" }, { status: 502 });
  }
}