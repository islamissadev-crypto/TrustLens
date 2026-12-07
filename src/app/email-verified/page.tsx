"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";

export default function EmailVerifiedPage() {
  const { t } = useTrustLens();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="auth-back" />

      <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-12 text-center">
        <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
          {t.auth.emailVerifiedTitle}
        </h1>
        <p className="mt-2 text-[14px] text-[#526071]">
          {t.auth.emailVerifiedSubtitle}
        </p>

        <div className="mt-6 rounded-xl bg-[#EAF2FB] px-5 py-4 text-start text-[13px] font-medium text-[#0B56A4]">
          {t.auth.emailVerifiedBanner}
        </div>

        <Link
          href="/scan"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
        >
          {t.auth.continueToScan}
        </Link>
      </main>
    </div>
  );
}
