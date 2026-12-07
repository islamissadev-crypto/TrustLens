"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SecurityTip } from "@/types/database";

export default function TipDetailPage() {
  const params = useParams<{ id: string }>();
  const tipId = params?.id;
  const { t } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [tip, setTip] = useState<SecurityTip | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!tipId) return;

    supabase
      .from("security_tips")
      .select("*")
      .eq("id", tipId)
      .eq("is_published", true)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setTip((data as SecurityTip) ?? null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [supabase, tipId]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />
        <main className="mx-auto w-full max-w-[740px] flex-1 px-5 py-10">
          <div className="h-9 w-40 animate-pulse rounded-lg bg-[#EAF2FB]" />
          <div className="mt-6 h-10 w-3/4 animate-pulse rounded-lg bg-[#EAF2FB]" />
          <div className="mt-4 h-36 w-full animate-pulse rounded-xl bg-[#F8FAFC]" />
        </main>
      </div>
    );
  }

  if (!tip) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />
        <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col items-center justify-center px-5 py-12 text-center">
          <p className="text-[15px] text-[#526071]">{t.awareness.emptyCategory}</p>
          <Link
            href="/awareness"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-5 text-[14px] font-semibold text-[#0B56A4]"
          >
            {t.awareness.backToAwareness}
          </Link>
        </main>
      </div>
    );
  }

  const catLabel = t.awareness.categories[tip.category] || tip.category;
  const words = tip.body.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(2, Math.min(6, Math.ceil(words / 60)));

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="mx-auto w-full max-w-[740px] flex-1 px-5 py-10 sm:px-8">
        <Link
          href="/awareness"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-4 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
        >
          {t.awareness.backToAwareness}
        </Link>

        <p className="mt-6 text-[13px] font-semibold text-[#0B56A4]">
          {catLabel} · {t.awareness.minRead(mins)}
        </p>

        <h1 className="mt-2 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-[#0F172A]">
          {tip.title}
        </h1>

        <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#334155]">
          {tip.body.split(/\n+/).map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-8 rounded-xl bg-[#EAF2FB] px-5 py-4 text-[13px] leading-relaxed text-[#0B56A4]">
          {t.awareness.calloutText}
        </div>
      </main>
    </div>
  );
}
