"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";

export default function HomePage() {
  const { t, dir } = useTrustLens();
  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-[1060px] px-5 py-10 sm:px-8 md:py-20">
          <div className="flex flex-col items-start justify-between gap-10 md:flex-row md:items-center">
            <div className="w-full max-w-[440px]">
              <h1 className="text-[42px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0F172A] sm:text-[50px]">
                <span className="block">{t.home.heroTitleLine1}</span>
                <span className="block text-[#0B56A4]">
                  {t.home.heroTitleLine2}
                </span>
              </h1>

              <p className="mt-2 max-w-[360px] text-[13px] leading-[1.4] text-[#64748B]">
                {t.home.heroSubtitle}
              </p>

              <Link
                href="/scan"
                className="mt-4 inline-flex h-[46px] w-full items-center justify-center gap-2.5 rounded-lg bg-[#0B56A4] px-6 text-[15px] font-semibold text-white transition hover:bg-[#094787] sm:w-auto"
              >
                <span>{t.home.startScan}</span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex h-[220px] w-full items-center justify-center sm:h-[260px] md:h-[280px] md:w-[340px]">
              <Image
                src="/trustlens-logo.png"
                alt="TrustLens"
                width={581}
                height={704}
                className="h-[150px] w-auto object-contain drop-shadow-[0_6px_12px_rgba(15,23,42,0.22)] sm:h-[176px]"
                priority
              />
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="border-t border-[#E5EAF1]">
          <div className="mx-auto max-w-[920px] px-5 py-10 sm:px-8 md:py-14">
            <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-[#0F172A] md:text-center">
              {t.home.howItWorks}
            </h2>

            <div className="mt-8 flex flex-col gap-5 md:mt-10 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3.5 md:flex-col md:text-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-[15px] font-bold text-[#0B56A4]">
                  1
                </span>
                <span className="text-[15px] font-semibold text-[#0F172A]">
                  {t.home.step1Title}
                </span>
              </div>

              <ArrowIcon className="hidden h-5 w-5 text-[#64748B] md:block" />

              <div className="flex items-center gap-3.5 md:flex-col md:text-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-[15px] font-bold text-[#0B56A4]">
                  2
                </span>
                <span className="text-[15px] font-semibold text-[#0F172A]">
                  {t.home.step2Title}
                </span>
              </div>

              <ArrowIcon className="hidden h-5 w-5 text-[#64748B] md:block" />

              <div className="flex items-center gap-3.5 md:flex-col md:text-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-[15px] font-bold text-[#0B56A4]">
                  3
                </span>
                <span className="text-[15px] font-semibold text-[#0F172A]">
                  {t.home.step3Title}
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
