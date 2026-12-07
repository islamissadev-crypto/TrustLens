"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function AuthCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = getSupabaseBrowserClient();
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      const code = searchParams.get("code");
      const type = searchParams.get("type");
      const next = searchParams.get("next") || "/scan";
      const errorDesc = searchParams.get("error_description");

      if (errorDesc) {
        if (active) setErrorText(errorDesc);
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) setErrorText(error.message);
          return;
        }
      } else {
        await supabase.auth.getSession();
      }

      if (!active) return;

      if (type === "recovery") {
        router.replace("/reset-password");
      } else if (type === "signup") {
        router.replace("/email-verified");
      } else {
        router.replace(next);
      }
    }

    void completeAuth();
    return () => {
      active = false;
    };
  }, [router, searchParams, supabase]);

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
