import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const type = url.searchParams.get("type");
  const next = url.searchParams.get("next") || "/scan";
  const callbackError = url.searchParams.get("error_description");
  const callbackPage = new URL("/auth/callback", url.origin);

  if (callbackError) {
    callbackPage.searchParams.set("error_description", callbackError);
    return NextResponse.redirect(callbackPage);
  }

  if (!code) {
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    callbackPage.searchParams.set("error_description", error.message);
    return NextResponse.redirect(callbackPage);
  }

  if (type === "recovery") {
    return NextResponse.redirect(new URL("/reset-password", url.origin));
  }

  if (type === "signup") {
    return NextResponse.redirect(new URL("/email-verified", url.origin));
  }

  const nextUrl = new URL(next, url.origin);
  return NextResponse.redirect(
    nextUrl.origin === url.origin ? nextUrl : new URL("/scan", url.origin)
  );
}
