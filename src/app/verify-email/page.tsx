"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const { t } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [resending, setResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    setStatusMessage(null);
    setErrorMessage(null);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback?type=signup`,
      },
    });
    setResending(false);

    if (error) {
      setErrorMessage(error.message || t.common.genericError);
    } else {
      setStatusMessage(t.auth.resendSent);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-12 text-center">
      <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
        {t.auth.verifyEmailTitle}
      </h1>
      <p className="mt-2 text-[14px] text-[#526071]">
        {t.auth.verifyEmailSubtitle(email || t.auth.emailPlaceholder)}
      </p>

      <div className="mt-6 rounded-xl bg-[#EAF2FB] px-5 py-4 text-start text-[13px] leading-relaxed text-[#0B56A4]">
        {t.auth.verifyEmailHint}
      </div>

      {statusMessage && (
        <p className="mt-4 text-[13px] font-medium text-[#166534]">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p className="mt-4 text-[13px] font-medium text-[#B91C1C]">
          {errorMessage}
        </p>
      )}

      <button
        type="button"
        disabled={resending || !email}
        onClick={handleResend}
        className="mt-6 h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787] disabled:opacity-60"
      >
        {t.auth.resendConfirmation}
      </button>

      <div className="mt-5">
        <Link
          href="/signup"
          className="text-[14px] font-semibold text-[#0B56A4] hover:underline"
        >
          {t.auth.changeEmailAddress}
        </Link>
      </div>

      <p className="mt-4 text-[13px] text-[#526071]">
        {t.auth.alreadyConfirmedHint}
      </p>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-back" />
      <Suspense fallback={null}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
