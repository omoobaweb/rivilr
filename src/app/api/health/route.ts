import { NextResponse } from "next/server";
import { GET as readiness } from "./ready/route";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const response = await readiness();
  const body = await response.json();
  return NextResponse.json({ service: "rivilr", ...body }, { status: response.status, headers: { "Cache-Control": "no-store" } });
}
