"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RiskBadge } from "@/components/RiskBadge";
import { DeleteScanModal } from "@/components/DeleteScanModal";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/i18n";
import type {
  ScanInputType,
  ScanReport,
  ScanWithReport,
} from "@/types/database";

function getReport(item: ScanWithReport): ScanReport | null {
  if (!item.scan_reports) return null;
  if (Array.isArray(item.scan_reports)) return item.scan_reports[0] ?? null;
  return item.scan_reports;
}

function getScanHeadline(
  item: ScanWithReport,
  report: ScanReport | null,
  fallbackFailed: string
): string {
  if (item.status === "failed") {
    return item.error_message || fallbackFailed;
  }
  if (report?.explanation) {
    const firstSentence = report.explanation.split(/[.!؟\n]/)[0]?.trim();
    if (firstSentence) {
      return firstSentence.length > 64
        ? `${firstSentence.slice(0, 64)}...`
        : firstSentence;
    }
  }
  const raw = (item.content_text || item.extracted_text || "").trim();
  if (raw) {
    return raw.length > 64 ? `${raw.slice(0, 64)}...` : raw;
  }
  return item.input_type.toUpperCase();
}

export default function ScanHistoryPage() {
  const {
    user,
    isGuest,
    isAuthLoading,
    language,
    t,
    authCapabilities,
    refreshScanCount,
  } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [scans, setScans] = useState<ScanWithReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | ScanInputType>("all");
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
    meta: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [guestError, setGuestError] = useState<string | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setTypeMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchHistory = useCallback(async () => {
    if (!user) {
      setScans([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(false);

    const { data, error } = await supabase
      .from("scans")
      .select("*, scan_reports(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setLoadError(true);
      setLoading(false);
      return;
    }

    setScans((data as ScanWithReport[]) ?? []);
    setLoading(false);
  }, [supabase, user]);

  useEffect(() => {
    if (isAuthLoading) return;
    let active = true;

    if (!user) {
      const id = window.setTimeout(() => {
        if (!active) return;
        setScans([]);
        setLoading(false);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(id);
      };
    }

    supabase
      .from("scans")
      .select("*, scan_reports(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setLoadError(true);
          setLoading(false);
          return;
        }
        setScans((data as ScanWithReport[]) ?? []);
        setLoadError(false);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthLoading, supabase, user]);

  const savedCount = useMemo(
    () => scans.filter((s) => s.is_saved).length,
    [scans]
  );

  const filteredScans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scans.filter((item) => {
      if (savedOnly && !item.is_saved) return false;
      if (typeFilter !== "all" && item.input_type !== typeFilter) return false;
      if (!q) return true;
      const rep = getReport(item);
      const haystack = [
        item.content_text,
        item.extracted_text,
        item.image_key,
        rep?.explanation,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [scans, savedOnly, typeFilter, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);

    const { error } = await supabase
      .from("scans")
      .delete()
      .eq("id", deleteTarget.id);

    setIsDeleting(false);

    if (error) {
      setDeleteError(t.common.genericError);
      return;
    }

    setScans((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    setDeleteTarget(null);
    await refreshScanCount();
  };

  const handleContinueAsGuest = async () => {
    setGuestError(null);
    if (authCapabilities.loaded && !authCapabilities.anonymousEnabled) {
      setGuestError(t.common.guestNotEnabled);
      return;
    }
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      setGuestError(t.common.guestNotEnabled);
    }
  };

  const typeOptions: Array<{ value: "all" | ScanInputType; label: string }> = [
    { value: "all", label: t.history.allTypes },
    { value: "url", label: t.scan.types.url },
    { value: "message", label: t.scan.types.message },
    { value: "image", label: t.scan.types.image },
    { value: "text", label: t.scan.types.text },
    { value: "email", label: t.scan.types.email },
    { value: "qr", label: t.scan.types.qr },
  ];

  const activeTypeLabel =
    typeOptions.find((o) => o.value === typeFilter)?.label ||
    t.history.allTypes;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-10 sm:px-8">
        <h1 className="text-[30px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
          {t.history.title}
        </h1>
        <p className="mt-1.5 text-[14px] text-[#526071]">
          {t.history.subtitle}
        </p>

        {/* Signed-out State */}
        {!isAuthLoading && !user && (
          <div className="mt-7 rounded-xl border border-[#DCE3EC] bg-white p-6">
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              {t.history.signedOutTitle}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#526071]">
              {t.history.signedOutDesc}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/login?next=/history"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B56A4] px-5 text-[14px] font-semibold text-white transition hover:bg-[#094787]"
              >
                {t.common.signIn}
              </Link>
              <button
                type="button"
                onClick={() => void handleContinueAsGuest()}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-5 text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
              >
                {t.common.continueAsGuest}
              </button>
            </div>
            {guestError && (
              <p className="mt-3 text-[13px] font-medium text-[#B91C1C]">
                {guestError}
              </p>
            )}
            <p className="mt-4 text-[12px] text-[#526071]">
              {t.history.signedOutNote}
            </p>
          </div>
        )}

        {/* Authenticated / Guest Content */}
        {user && (
          <>
            {isGuest && (
              <div className="mt-6 rounded-xl bg-[#EAF2FB] p-5">
                <p className="text-[12px] font-bold text-[#0B56A4]">
                  {t.history.guestBannerTag}
                </p>
                <p className="mt-1 text-[16px] font-bold text-[#0F172A]">
                  {t.history.guestBannerTitle}
                </p>
                <p className="mt-1 text-[13px] text-[#526071]">
                  {t.history.guestBannerDesc}
                </p>
                <Link
                  href="/upgrade"
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
                >
                  {t.common.upgradeAccount}
                </Link>
              </div>
            )}

            {/* Search & Filters */}
            <div className="mt-6 space-y-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.history.searchPlaceholder}
                className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setTypeMenuOpen((prev) => !prev)}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D5DCE6] bg-white px-4 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
                  >
                    <span>{activeTypeLabel}</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {typeMenuOpen && (
                    <div className="absolute start-0 top-11 z-20 w-[190px] rounded-xl border border-[#DCE3EC] bg-white py-1.5 shadow-lg">
                      {typeOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setTypeFilter(opt.value);
                            setTypeMenuOpen(false);
                          }}
                          className={`block w-full px-4 py-2 text-start text-[13px] font-semibold transition ${
                            typeFilter === opt.value
                              ? "bg-[#EAF2FB] text-[#0B56A4]"
                              : "text-[#0B56A4] hover:bg-[#F8FAFC]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSavedOnly((prev) => !prev)}
                  className={`inline-flex h-10 items-center rounded-lg border px-4 text-[13px] font-semibold transition ${
                    savedOnly
                      ? "border-[#0B56A4] bg-[#0B56A4] text-white"
                      : "border-[#D5DCE6] bg-white text-[#0B56A4] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {savedOnly
                    ? t.history.savedCount(savedCount)
                    : t.history.saved}
                </button>
              </div>
            </div>

            {/* Loading State */}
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

            {/* Load Error State */}
            {!loading && loadError && (
              <div className="mt-6 rounded-xl border border-[#DCE3EC] bg-white p-6">
                <h2 className="text-[18px] font-bold text-[#0F172A]">
                  {t.history.loadErrorTitle}
                </h2>
                <p className="mt-1.5 text-[14px] text-[#526071]">
                  {t.history.loadErrorDesc}
                </p>
                <button
                  type="button"
                  onClick={() => void fetchHistory()}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-[#0B56A4] px-5 text-[14px] font-semibold text-white transition hover:bg-[#094787]"
                >
                  {t.common.tryAgain}
                </button>
              </div>
            )}

            {/* Empty State */}
            {!loading && !loadError && scans.length === 0 && (
              <div className="mt-6 rounded-xl border border-[#DCE3EC] bg-white p-6">
                <h2 className="text-[18px] font-bold text-[#0F172A]">
                  {t.history.emptyTitle}
                </h2>
                <p className="mt-1.5 text-[14px] text-[#526071]">
                  {t.history.emptyDesc}
                </p>
                <Link
                  href="/scan"
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-[#0B56A4] px-5 text-[14px] font-semibold text-white transition hover:bg-[#094787]"
                >
                  {t.history.startScan}
                </Link>
              </div>
            )}

            {/* Empty Filtered State */}
            {!loading &&
              !loadError &&
              scans.length > 0 &&
              filteredScans.length === 0 && (
                <div className="mt-6 rounded-xl border border-[#DCE3EC] bg-white p-6">
                  <h2 className="text-[17px] font-bold text-[#0F172A]">
                    {t.history.emptyFilteredTitle}
                  </h2>
                  <p className="mt-1 text-[14px] text-[#526071]">
                    {t.history.emptyFilteredDesc}
                  </p>
                </div>
              )}

            {/* Populated List */}
            {!loading && !loadError && filteredScans.length > 0 && (
              <>
                <div className="mt-5 space-y-3">
                  {filteredScans.map((item) => {
                    const rep = getReport(item);
                    const isFailed = item.status === "failed";
                    const headline = getScanHeadline(
                      item,
                      rep,
                      t.history.failedMessageFallback
                    );
                    const excerpt =
                      item.content_text ||
                      item.extracted_text ||
                      (item.image_key
                        ? t.history.extractedFromFile(
                            item.image_key.split("/").pop() || "image"
                          )
                        : "");
                    const { date, time } = formatDateTime(
                      item.created_at,
                      language
                    );
                    const typeName =
                      t.scan.types[item.input_type] || item.input_type;
                    const metaLine = `${typeName} · ${date}${
                      time ? ` · ${time}` : ""
                    }`;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#DCE3EC] bg-white p-5"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h2 className="truncate text-[15px] font-bold text-[#0F172A]">
                                {headline}
                              </h2>
                              <div className="hidden sm:block">
                                <RiskBadge
                                  riskLevel={rep?.risk_level}
                                  isFailed={isFailed}
                                />
                              </div>
                            </div>

                            <div className="mt-2 sm:hidden">
                              <RiskBadge
                                riskLevel={rep?.risk_level}
                                isFailed={isFailed}
                              />
                            </div>

                            {excerpt && (
                              <p className="mt-1.5 truncate text-[13px] text-[#526071]">
                                {excerpt}
                              </p>
                            )}

                            <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#526071]">
                              <span>{metaLine}</span>
                              {item.is_saved && (
                                <span className="font-semibold text-[#0B56A4]">
                                  {t.history.saved}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:w-[136px] sm:flex-col">
                            {isFailed ? (
                              <Link
                                href="/scan"
                                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-3 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
                              >
                                {t.history.retryScan}
                              </Link>
                            ) : (
                              <Link
                                href={`/report/${item.id}`}
                                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-3 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
                              >
                                {t.history.openReport}
                              </Link>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget({
                                  id: item.id,
                                  title: headline,
                                  meta: metaLine,
                                });
                              }}
                              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-3 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#FDF2F2] hover:text-[#B91C1C]"
                            >
                              {t.history.deleteBtn}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-4 text-[12px] text-[#526071]">
                  {savedOnly
                    ? t.history.showingSaved(filteredScans.length)
                    : t.history.showingScans(filteredScans.length)}
                </p>
              </>
            )}
          </>
        )}
      </main>

      <DeleteScanModal
        open={Boolean(deleteTarget)}
        scanTitle={deleteTarget?.title || ""}
        scanMeta={deleteTarget?.meta || ""}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
