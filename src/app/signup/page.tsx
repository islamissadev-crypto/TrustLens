"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { GoogleIcon } from "@/components/GoogleIcon";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const { t, authCapabilities } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setPasswordError(null);
    setConfirmError(null);
    setFormError(null);

    const trimmedEmail = email.trim();
    let hasError = false;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError(t.auth.invalidEmailError);
      hasError = true;
    }

    if (password.length < 8) {
      setPasswordError(t.auth.passwordTooShortError);
      hasError = true;
    }

    if (password !== confirmPassword) {
      setConfirmError(t.auth.passwordsMismatchError);
      hasError = true;
    }

    if (hasError) return;

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback?type=signup`,
      },
    });
    setSubmitting(false);

    if (error) {
      setFormError(error.message || t.common.genericError);
      return;
    }

    if (data.session) {
      router.push("/email-verified");
    } else {
      router.push(`/verify-email?email=${encodeURIComponent(trimmedEmail)}`);
    }
  };

  const handleGoogleSignup = async () => {
    setFormError(null);
    if (authCapabilities.loaded && !authCapabilities.googleEnabled) {
      setFormError(t.common.googleNotEnabled);
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/scan`,
      },
    });
    if (error) {
      setSubmitting(false);
      setFormError(t.common.googleNotEnabled);
    }
  };

  const handleGuestSignup = async () => {
    setFormError(null);
    if (authCapabilities.loaded && !authCapabilities.anonymousEnabled) {
      setFormError(t.common.guestNotEnabled);
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInAnonymously();
    setSubmitting(false);
    if (error) {
      setFormError(t.common.guestNotEnabled);
      return;
    }
    router.push("/scan");
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-signup" />

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-5 py-10">
        <div className="text-center">
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.auth.signupTitle}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#526071]">
            {t.auth.signupSubtitle}
          </p>
        </div>

        <form onSubmit={handleSignup} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.auth.emailLabel}
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder={t.auth.emailPlaceholder}
              className={`h-11 w-full rounded-lg border bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:outline-none ${
                emailError
                  ? "border-[#B91C1C]"
                  : "border-[#D5DCE6] focus:border-[#0B56A4]"
              }`}
            />
            {emailError && (
              <p className="mt-1.5 text-[12px] font-medium text-[#B91C1C]">
                {emailError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.auth.passwordLabel}
            </label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              placeholder={t.auth.createPasswordPlaceholder}
              className={`h-11 w-full rounded-lg border bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:outline-none ${
                passwordError
                  ? "border-[#B91C1C]"
                  : "border-[#D5DCE6] focus:border-[#0B56A4]"
              }`}
            />
            {passwordError && (
              <p className="mt-1.5 text-[12px] font-medium text-[#B91C1C]">
                {passwordError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-confirm"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.auth.confirmPasswordLabel}
            </label>
            <input
              id="signup-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (confirmError) setConfirmError(null);
              }}
              placeholder={t.auth.confirmPasswordPlaceholder}
              className={`h-11 w-full rounded-lg border bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:outline-none ${
                confirmError
                  ? "border-[#B91C1C]"
                  : "border-[#D5DCE6] focus:border-[#0B56A4]"
              }`}
            />
            {confirmError && (
              <p className="mt-1.5 text-[12px] font-medium text-[#B91C1C]">
                {confirmError}
              </p>
            )}
          </div>

          {formError && (
            <div className="rounded-lg border border-[#F5C2C7] bg-[#FDF2F2] px-4 py-3 text-[13px] font-medium text-[#B91C1C]">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787] disabled:opacity-60"
          >
            {t.auth.createAccountButton}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5EAF1]" />
          <span className="text-[12px] text-[#8A94A6]">{t.common.or}</span>
          <div className="h-px flex-1 bg-[#E5EAF1]" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleSignup}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-60"
        >
          <GoogleIcon />
          <span>{t.common.continueWithGoogle}</span>
        </button>

        <div className="mt-5 text-center">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGuestSignup}
            className="text-[14px] font-semibold text-[#0B56A4] hover:underline disabled:opacity-60"
          >
            {t.common.continueAsGuest}
          </button>
        </div>

        <p className="mt-5 text-center text-[13px] text-[#526071]">
          {t.auth.alreadyHaveAccount}{" "}
          <Link
            href="/login"
            className="font-semibold text-[#0B56A4] hover:underline"
          >
            {t.common.logIn}
          </Link>
        </p>
      </main>
    </div>
  );
}
