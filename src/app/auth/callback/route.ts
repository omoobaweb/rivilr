import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const destination = url.searchParams.get("next");
  const safeDestination = destination && destination.startsWith("/") && !destination.startsWith("//") ? destination : "/workspace";
  return NextResponse.redirect(new URL(safeDestination, url.origin));
}