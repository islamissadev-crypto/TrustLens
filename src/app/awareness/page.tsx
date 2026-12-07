"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { languageOptions } from "@/lib/i18n";
import type { AppLanguage, SecurityTip, TipCategory } from "@/types/database";

function estimateReadMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.min(6, Math.ceil(words / 60)));
}

export default function AwarenessCenterPage() {
  const { language, dir, t, setLanguage } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [overrideLang, setOverrideLang] = useState<AppLanguage | null>(null);
  const tipsLanguage = overrideLang ?? language;
  const [selectedCategory, setSelectedCategory] = useState<"all" | TipCategory>(
    "all"
  );
  const [tips, setTips] = useState<SecurityTip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const fetchTips = useCallback(async () => {
    const { data, error } = await supabase
      .from("security_tips")
      .select("*")
      .eq("is_published", true)
      .eq("language", tipsLanguage)
      .order("sort_order", { ascending: true });

    if (error) {
      setLoadError(true);
      setLoading(false);
      return;
    }

    setTips((data as SecurityTip[]) ?? []);
    setLoadError(false);
    setLoading(false);
  }, [supabase, tipsLanguage]);

  useEffect(() => {
    let active = true;
    supabase
      .from("security_tips")
      .select("*")
      .eq("is_published", true)
      .eq("language", tipsLanguage)
      .order("sort_order", { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setLoadError(true);
          setLoading(false);
          return;
        }
        setTips((data as SecurityTip[]) ?? []);
        setLoadError(false);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [supabase, tipsLanguage]);

  const filteredTips = useMemo(() => {
    if (selectedCategory === "all") return tips;
    return tips.filter((tip) => tip.category === selectedCategory);
  }, [tips, selectedCategory]);

  const categories: Array<{ key: "all" | TipCategory; label: string }> = [
    { key: "all", label: t.awareness.categories.all },
    { key: "links", label: t.awareness.categories.links },
    { key: "messages", label: t.awareness.categories.messages },
    { key: "images", label: t.awareness.categories.images },
    { key: "accounts", label: t.awareness.categories.accounts },
    { key: "general", label: t.awareness.categories.general },
  ];

  const currentLangObj =
    languageOptions.find((l) => l.code === tipsLanguage) || languageOptions[0];
  const ChevronIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-10 sm:px-8">
        <div className="md:text-center">
          <h1 className="text-[30px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.awareness.title}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#526071]">
            {t.awareness.subtitle}
          </p>
        </div>

        {/* Language indicator / switcher */}
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              const order: AppLanguage[] = ["en", "ar", "ku"];
              const next =
                order[(order.indexOf(tipsLanguage) + 1) % order.length];
              setLoading(true);
              setOverrideLang(next);
              void setLanguage(next, false);
            }}
            className="inline-flex h-9 items-center rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
          >
            {currentLangObj.nativeName}
          </button>
        </div>

        {/* 6 Category Filter Pills */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
          {categories.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`h-10 rounded-lg border px-3 text-[13px] font-semibold transition ${
                  active
                    ? "border-[#0B56A4] bg-[#0B56A4] text-white"
                    : "border-[#D5DCE6] bg-white text-[#0B56A4] hover:bg-[#F8FAFC]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Loading */}
        {loading && (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-[#DCE3EC] bg-[#F8FAFC]"
              />
            ))}
          </div>
        )}

        {/* Load Error */}
        {!loading && loadError && (
          <div className="mt-6 rounded-xl border border-[#DCE3EC] bg-white p-6 text-center">
            <p className="text-[14px] text-[#526071]">{t.awareness.loadError}</p>
            <button
              type="button"
              onClick={() => void fetchTips()}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-[#0B56A4] px-5 text-[14px] font-semibold text-white"
            >
              {t.common.tryAgain}
            </button>
          </div>
        )}

        {/* Language Unavailable Fallback (e.g., Kurdish when 0 'ku' tips exist in DB) */}
        {!loading && !loadError && tips.length === 0 && (
          <div className="mt-8">
            <h2 className="text-[22px] font-extrabold text-[#0F172A]">
              {t.awareness.unavailableTitle(currentLangObj.englishName)}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#526071]">
              {t.awareness.unavailableDesc}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setOverrideLang("en");
              }}
              className="mt-5 h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
            >
              {t.awareness.browseEnglishTips}
            </button>
          </div>
        )}

        {/* Empty Category */}
        {!loading &&
          !loadError &&
          tips.length > 0 &&
          filteredTips.length === 0 && (
            <div className="mt-6 rounded-xl border border-[#DCE3EC] bg-white p-6 text-center text-[14px] text-[#526071]">
              {t.awareness.emptyCategory}
            </div>
          )}

        {/* Populated Tips List */}
        {!loading && !loadError && filteredTips.length > 0 && (
          <div className="mt-6 space-y-3.5">
            {filteredTips.map((tip) => {
              const catLabel =
                t.awareness.categories[tip.category] || tip.category;
              const mins = estimateReadMinutes(tip.body);
              return (
                <Link
                  key={tip.id}
                  href={`/awareness/${tip.id}`}
                  className="block rounded-xl border border-[#DCE3EC] bg-white p-5 transition hover:border-[#B6C7DC]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-[16px] font-bold text-[#0F172A]">
                        {tip.title}
                      </h2>
                      <p className="mt-1 text-[12px] font-semibold text-[#0B56A4]">
                        {catLabel} · {t.awareness.minRead(mins)}
                      </p>
                      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#526071]">
                        {tip.body}
                      </p>
                    </div>

                    <ChevronIcon className="hidden h-4 w-4 shrink-0 text-[#526071] sm:block" />
                  </div>

                  <div className="mt-3 sm:hidden">
                    <span className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D5DCE6] px-4 text-[13px] font-semibold text-[#0B56A4]">
                      {t.awareness.readTip}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
