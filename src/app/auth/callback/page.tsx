"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function AuthCallbackHandler() {
  const searchParams = useSearchParams();
  const supabase = getSupabaseBrowserClient();
  const [errorText, setErrorText] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = searchParams.get("code");
    const type = searchParams.get("type");
    const next = searchParams.get("next") || "/scan";
    const errorDesc = searchParams.get("error_description");

    async function completeAuth() {
      if (errorDesc) {
        setErrorText(errorDesc);
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setErrorText(error.message);
          return;
        }
      } else {
        const { error } = await supabase.auth.getSession();
        if (error) {
          setErrorText(error.message);
          return;
        }
      }

      const destination =
        type === "recovery"
          ? "/reset-password"
          : type === "signup"
            ? "/email-verified"
            : next;
      const target = new URL(destination, window.location.origin);
      window.location.replace(
        target.origin === window.location.origin
          ? target.href
          : new URL("/scan", window.location.origin).href
      );
    }

    void completeAuth();
  }, [searchParams, supabase]);

  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col items-center justify-center px-5 py-12 text-center">
      {errorText ? (
        <div className="w-full rounded-xl border border-[#F5C2C7] bg-[#FDF2F2] p-5 text-[14px] text-[#B91C1C]">
          {errorText}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-trustlens-spin rounded-full border-4 border-[#EAF2FB] border-t-[#0B56A4]" />
        </div>
      )}
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-back" />
      <Suspense fallback={null}>
        <AuthCallbackHandler />
      </Suspense>
    </div>
  );
}
