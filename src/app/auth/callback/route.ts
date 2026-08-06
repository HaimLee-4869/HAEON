import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeDestination(value: string | null): string {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeDestination(request.nextUrl.searchParams.get("next")), request.url));
  }
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("error", "callback");
  return NextResponse.redirect(loginUrl);
}
