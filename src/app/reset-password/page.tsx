"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const { t } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updated, setUpdated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage(t.auth.passwordTooShortError);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t.auth.passwordsMismatchError);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (error) {
      setErrorMessage(error.message || t.common.genericError);
      return;
    }

    setUpdated(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-back" />

      {!updated ? (
        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-5 py-12">
          <div className="text-center">
            <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
              {t.auth.resetTitle}
            </h1>
            <p className="mt-2 text-[14px] text-[#526071]">
              {t.auth.resetSubtitle}
            </p>
          </div>

          <form onSubmit={handleUpdate} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="reset-password"
                className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.auth.newPasswordLabel}
              </label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.createPasswordPlaceholder}
                className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] focus:border-[#0B56A4] focus:outline-none"
              />
              <p className="mt-1.5 text-[12px] text-[#526071]">
                {t.auth.passwordHint}
              </p>
            </div>

            <div>
              <label
                htmlFor="reset-confirm"
                className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.auth.confirmPasswordLabel}
              </label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t.auth.confirmPasswordPlaceholder}
                className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] focus:border-[#0B56A4] focus:outline-none"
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
              {t.auth.updatePasswordButton}
            </button>
          </form>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-12 text-center">
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.auth.passwordUpdatedTitle}
          </h1>
          <p className="mt-2 text-[14px] text-[#526071]">
            {t.auth.passwordUpdatedSubtitle}
          </p>

          <div className="mt-6 rounded-xl bg-[#EAF2FB] px-5 py-4 text-start text-[13px] font-medium text-[#0B56A4]">
            {t.auth.passwordUpdatedBanner}
          </div>

          <Link
            href="/login"
            className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
          >
            {t.common.backToLogin}
          </Link>
        </main>
      )}
    </div>
  );
}
