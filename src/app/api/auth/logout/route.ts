import { NextResponse, type NextRequest } from "next/server";
import { clearSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  await clearSession();
  return NextResponse.redirect(new URL("/", request.nextUrl.origin));
}

export async function POST(request: NextRequest) {
  return GET(request);
}
