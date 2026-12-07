"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { GoogleIcon } from "@/components/GoogleIcon";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/scan";
  const { t, authCapabilities } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage(t.auth.loginInvalidError);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        router.push(
          `/verify-email?email=${encodeURIComponent(email.trim())}`
        );
        return;
      }
      setErrorMessage(t.auth.loginInvalidError);
      return;
    }

    router.push(nextPath);
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    if (authCapabilities.loaded && !authCapabilities.googleEnabled) {
      setErrorMessage(t.common.googleNotEnabled);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      setSubmitting(false);
      setErrorMessage(t.common.googleNotEnabled);
    }
  };

  const handleGuestLogin = async () => {
    setErrorMessage(null);
    if (authCapabilities.loaded && !authCapabilities.anonymousEnabled) {
      setErrorMessage(t.common.guestNotEnabled);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInAnonymously();
    setSubmitting(false);

    if (error) {
      setErrorMessage(t.common.guestNotEnabled);
      return;
    }

    router.push(nextPath);
  };

  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-5 py-10">
      <div className="text-center">
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
          {t.auth.loginTitle}
        </h1>
        <p className="mt-1.5 text-[14px] text-[#526071]">
          {t.auth.loginSubtitle}
        </p>
      </div>

      <form onSubmit={handleLogin} className="mt-7 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
          >
            {t.auth.emailLabel}
          </label>
          <input
            id="login-email"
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
            htmlFor="login-password"
            className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
          >
            {t.auth.passwordLabel}
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
          />
          <div className="mt-2 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-[13px] font-semibold text-[#0B56A4] hover:underline"
            >
              {t.auth.forgotPasswordLink}
            </Link>
          </div>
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
          {t.auth.loginButton}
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
        onClick={handleGoogleLogin}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-60"
      >
        <GoogleIcon />
        <span>{t.common.continueWithGoogle}</span>
      </button>

      <div className="mt-5 text-center">
        <button
          type="button"
          disabled={submitting}
          onClick={handleGuestLogin}
          className="text-[14px] font-semibold text-[#0B56A4] hover:underline disabled:opacity-60"
        >
          {t.common.continueAsGuest}
        </button>
      </div>

      <p className="mt-5 text-center text-[13px] text-[#526071]">
        {t.auth.dontHaveAccount}{" "}
        <Link
          href="/signup"
          className="font-semibold text-[#0B56A4] hover:underline"
        >
          {t.common.signUp}
        </Link>
      </p>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-login" />
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
