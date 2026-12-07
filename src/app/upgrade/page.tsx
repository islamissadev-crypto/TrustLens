"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { GoogleIcon } from "@/components/GoogleIcon";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function UpgradeAccountPage() {
  const router = useRouter();
  const { t, authCapabilities, refreshProfile } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUpgradeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage(t.auth.invalidEmailError);
      return;
    }

    if (password.length < 8) {
      setErrorMessage(t.auth.passwordTooShortError);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t.auth.passwordsMismatchError);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (error) {
      setErrorMessage(error.message || t.common.genericError);
      return;
    }

    await refreshProfile();
    router.push(`/verify-email?email=${encodeURIComponent(email.trim())}`);
  };

  const handleUpgradeGoogle = async () => {
    setErrorMessage(null);
    if (authCapabilities.loaded && !authCapabilities.googleEnabled) {
      setErrorMessage(t.common.googleNotEnabled);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.linkIdentity({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
      },
    });
    if (error) {
      setSubmitting(false);
      setErrorMessage(t.common.googleNotEnabled);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-back" />

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-5 py-10">
        <div className="text-center">
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.auth.upgradeTitle}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#526071]">
            {t.auth.upgradeSubtitle}
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-[#EAF2FB] px-4 py-3 text-center text-[13px] font-medium text-[#0B56A4]">
          {t.auth.upgradeBanner}
        </div>

        <form onSubmit={handleUpgradeEmail} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="upgrade-email"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.auth.emailLabel}
            </label>
            <input
              id="upgrade-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="upgrade-password"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.auth.passwordLabel}
            </label>
            <input
              id="upgrade-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.auth.createPasswordPlaceholder}
              className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
            />
            <p className="mt-1.5 text-[12px] text-[#526071]">
              {t.auth.passwordHint}
            </p>
          </div>

          <div>
            <label
              htmlFor="upgrade-confirm"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.auth.confirmPasswordLabel}
            </label>
            <input
              id="upgrade-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t.auth.confirmPasswordPlaceholder}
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
            {t.auth.upgradeWithEmail}
          </button>
        </form>

        <button
          type="button"
          disabled={submitting}
          onClick={handleUpgradeGoogle}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-60"
        >
          <GoogleIcon />
          <span>{t.common.continueWithGoogle}</span>
        </button>

        <div className="mt-5 text-center">
          <Link
            href="/profile"
            className="text-[14px] font-semibold text-[#0B56A4] hover:underline"
          >
            {t.auth.notNow}
          </Link>
        </div>
      </main>
    </div>
  );
}
