"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const { t } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sendReset = async (targetEmail: string) => {
    setErrorMessage(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail.trim())) {
      setErrorMessage(t.auth.invalidEmailError);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(
      targetEmail.trim(),
      {
        redirectTo: `${window.location.origin}/api/auth/callback?type=recovery`,
      }
    );
    setSubmitting(false);

    if (error) {
      setErrorMessage(error.message || t.common.genericError);
      return;
    }

    setSent(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendReset(email);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-back" />

      {!sent ? (
        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-5 py-12">
          <div className="text-center">
            <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
              {t.auth.forgotTitle}
            </h1>
            <p className="mt-2 text-[14px] text-[#526071]">
              {t.auth.forgotSubtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.auth.emailLabel}
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.auth.emailPlaceholder}
                className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
              />
            </div>

            {errorMessage && (
              <div className="rounded-lg border border-[#F5C2C7] bg-[#FDF2F2] px-4 py-3 text-[13px] font-medium text-[#B91C1C]">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787] disabled:opacity-60"
            >
              {t.auth.sendResetLink}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="text-[14px] font-semibold text-[#0B56A4] hover:underline"
            >
              {t.common.backToLogin}
            </Link>
          </div>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-12 text-center">
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.auth.checkInboxTitle}
          </h1>
          <p className="mt-2 text-[14px] text-[#526071]">
            {t.auth.checkInboxSubtitle(email.trim())}
          </p>

          <div className="mt-6 rounded-xl bg-[#EAF2FB] px-5 py-4 text-start text-[13px] leading-relaxed text-[#0B56A4]">
            {t.auth.checkInboxHint}
          </div>

          {errorMessage && (
            <p className="mt-4 text-[13px] font-medium text-[#B91C1C]">
              {errorMessage}
            </p>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={() => void sendReset(email)}
            className="mt-6 h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787] disabled:opacity-60"
          >
            {t.auth.resendEmail}
          </button>

          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-5 text-[14px] font-semibold text-[#0B56A4] hover:underline"
          >
            {t.auth.useDifferentEmail}
          </button>
        </main>
      )}
    </div>
  );
}
