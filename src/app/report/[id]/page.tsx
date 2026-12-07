"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { RiskGauge } from "@/components/RiskGauge";
import { RiskBadge } from "@/components/RiskBadge";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/i18n";
import type {
  Scan,
  ScanIndicator,
  ScanReport,
  IndicatorSeverity,
} from "@/types/database";

const CONFIDENCE_SCORE_MAP: Record<string, number> = {
  high: 94,
  medium: 72,
  low: 45,
};

function SeverityPill({
  severity,
  indicatorType,
}: {
  severity: IndicatorSeverity;
  indicatorType: string;
}) {
  const { t } = useTrustLens();
  const formattedType = indicatorType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const sevName =
    severity === "high"
      ? t.report.confidenceLevels.high
      : severity === "medium"
        ? t.report.confidenceLevels.medium
        : t.report.confidenceLevels.low;

  const style =
    severity === "high"
      ? "bg-[#FDECEC] text-[#991B1B]"
      : severity === "medium"
        ? "bg-[#FDECEC] text-[#991B1B]"
        : "bg-[#FEF3D6] text-[#92400E]";

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-semibold ${style}`}
    >
      {t.report.severityLabel(sevName)} · {formattedType}
    </span>
  );
}

export default function SecurityReportPage() {
  const params = useParams<{ id: string }>();
  const scanId = params?.id;
  const { user, isAuthLoading, language, t } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [scan, setScan] = useState<Scan | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [indicators, setIndicators] = useState<ScanIndicator[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [savingToggle, setSavingToggle] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;
    let active = true;

    async function fetchReport() {
      if (!scanId || !user) {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      const { data: scanData, error: scanError } = await supabase
        .from("scans")
        .select("*")
        .eq("id", scanId)
        .maybeSingle();

      if (!active) return;

      if (scanError || !scanData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data: reportData } = await supabase
        .from("scan_reports")
        .select("*")
        .eq("scan_id", scanId)
        .maybeSingle();

      let indicatorList: ScanIndicator[] = [];
      if (reportData?.id) {
        const { data: indData } = await supabase
          .from("scan_indicators")
          .select("*")
          .eq("report_id", reportData.id)
          .order("created_at", { ascending: true });
        if (indData) indicatorList = indData as ScanIndicator[];
      }

      if (!active) return;
      setScan(scanData as Scan);
      setReport((reportData as ScanReport) ?? null);
      setIndicators(indicatorList);
      setNotFound(false);
      setLoading(false);
    }

    void fetchReport();
    return () => {
      active = false;
    };
  }, [isAuthLoading, scanId, supabase, user]);

  const handleToggleSave = async () => {
    if (!scan) return;
    setSavingToggle(true);
    const nextSaved = !scan.is_saved;
    const { error } = await supabase
      .from("scans")
      .update({ is_saved: nextSaved })
      .eq("id", scan.id);

    setSavingToggle(false);
    if (!error) {
      setScan({ ...scan, is_saved: nextSaved });
      setJustSaved(nextSaved);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />
        <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-12">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#EAF2FB]" />
          <div className="mt-6 h-40 w-full animate-pulse rounded-xl bg-[#EAF2FB]" />
          <div className="mt-6 h-32 w-full animate-pulse rounded-xl bg-[#F8FAFC]" />
        </main>
      </div>
    );
  }

  if (notFound || !scan) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />
        <main className="mx-auto flex w-full max-w-[520px] flex-1 flex-col items-center justify-center px-5 py-14 text-center">
          <h1 className="text-[24px] font-extrabold text-[#0F172A]">
            {t.report.notFoundTitle}
          </h1>
          <p className="mt-2 text-[14px] text-[#526071]">
            {t.report.notFoundDesc}
          </p>
          <Link
            href="/history"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-[#0B56A4] px-6 text-[14px] font-semibold text-white transition hover:bg-[#094787]"
          >
            {t.report.backToHistory}
          </Link>
        </main>
      </div>
    );
  }

  const riskLevel = report?.risk_level ?? "unknown";
  const isUnknown = riskLevel === "unknown";
  const typeLabel = t.scan.types[scan.input_type] || scan.input_type;
  const dateStr = formatDate(scan.created_at, language);

  const confidencePct = report?.confidence_level
    ? CONFIDENCE_SCORE_MAP[report.confidence_level] ?? 72
    : null;
  const confidenceWord = report?.confidence_level
    ? t.report.confidenceLevels[report.confidence_level]
    : "";

  const recommendations = Array.isArray(report?.recommendations)
    ? report.recommendations
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-10 sm:px-8">
        <h1 className="text-[30px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
          {t.report.title}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          {report?.is_demo && (
            <span className="inline-flex items-center rounded-md bg-[#EAF2FB] px-2.5 py-1 text-[12px] font-semibold text-[#0B56A4]">
              {t.report.demoBadge}
            </span>
          )}
          <span className="text-[13px] text-[#526071]">
            {t.report.scanTypeLabel(typeLabel, dateStr)}
          </span>
        </div>

        {/* Risk Score Summary Card */}
        <section className="mt-5 rounded-xl bg-[#EAF2FB] p-6">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <RiskGauge
              score={report?.risk_score ?? null}
              riskLevel={riskLevel}
              label={t.report.riskScoreLabel}
            />

            <div className="flex-1">
              <RiskBadge riskLevel={riskLevel} />
              <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-[#0F172A]">
                {report?.explanation || t.report.noIndicatorsUnknownDesc}
              </p>
              <p className="mt-2 text-[13px] font-semibold text-[#475569]">
                {isUnknown || !confidencePct
                  ? t.report.confidenceUnavailable
                  : t.report.confidenceLine(confidencePct, confidenceWord)}
              </p>
            </div>
          </div>
        </section>

        <p className="mt-3 text-[12px] text-[#526071]">
          {report?.limitations || t.report.defaultDisclaimer}
        </p>

        {/* Detected Indicators */}
        <section className="mt-7">
          <h2 className="text-[16px] font-bold text-[#0F172A]">
            {t.report.detectedIndicators}
          </h2>

          {indicators.length === 0 ? (
            <div className="mt-3 rounded-xl border border-[#DCE3EC] bg-white p-5">
              <p className="text-[14px] font-bold text-[#0F172A]">
                {t.report.noIndicatorsTitle}
              </p>
              <p className="mt-1 text-[13px] text-[#526071]">
                {isUnknown
                  ? t.report.noIndicatorsUnknownDesc
                  : t.report.noIndicatorsDesc}
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {indicators.map((ind) => (
                <div
                  key={ind.id}
                  className="rounded-xl border border-[#DCE3EC] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SeverityPill
                      severity={ind.severity}
                      indicatorType={ind.indicator_type}
                    />
                    <span className="text-[12px] text-[#526071]">
                      {t.report.layerLabels[ind.layer] || ind.layer}
                    </span>
                  </div>

                  {ind.suspicious_excerpt && (
                    <p className="mt-3 text-[14px] font-bold text-[#0F172A]">
                      {ind.suspicious_excerpt}
                    </p>
                  )}

                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#526071]">
                    {ind.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <section className="mt-5 rounded-xl border border-[#DCE3EC] bg-white p-5">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              {t.report.recommendationsTitle}
            </h2>
            <ul className="mt-2.5 list-disc space-y-1.5 ps-5 text-[13px] leading-relaxed text-[#334155]">
              {recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Extracted Text / OCR (shown for image & qr scans) */}
        {(scan.input_type === "image" || scan.input_type === "qr") && (
          <section className="mt-5 rounded-xl border border-[#DCE3EC] bg-white p-5">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              {t.report.extractedTextTitle}
            </h2>
            <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#526071]">
              {scan.extracted_text || scan.content_text || t.report.noReadableText}
            </p>
            <p className="mt-2.5 text-[12px] text-[#526071]">
              {t.report.ocrStatusLabel(
                t.report.ocrStatusValues[scan.ocr_status] || scan.ocr_status
              )}
            </p>
          </section>
        )}

        {/* Collapsible Technical Details */}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setShowTechDetails((prev) => !prev)}
            className="text-[13px] font-semibold text-[#0B56A4] hover:underline"
          >
            {t.report.technicalDetails} {showTechDetails ? "−" : "+"}
          </button>

          {showTechDetails && (
            <div className="mt-3 rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] p-4 text-start text-[12px] text-[#526071]">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-[#0F172A]">
                    {t.report.scanIdLabel}:
                  </span>{" "}
                  <span className="font-mono">{scan.id}</span>
                </div>
                {report?.model_version && (
                  <div>
                    <span className="font-semibold text-[#0F172A]">
                      {t.report.modelLabel}:
                    </span>{" "}
                    {report.model_version}
                  </div>
                )}
                {typeof report?.processing_ms === "number" && (
                  <div>
                    <span className="font-semibold text-[#0F172A]">
                      {t.report.processingTimeLabel}:
                    </span>{" "}
                    {report.processing_ms} ms
                  </div>
                )}
                {report?.layer_scores &&
                  Object.keys(report.layer_scores).length > 0 && (
                    <div>
                      <span className="font-semibold text-[#0F172A]">
                        {t.report.layerScoresLabel}:
                      </span>{" "}
                      {Object.entries(report.layer_scores)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(" · ")}
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href="/scan"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
          >
            {isUnknown ? t.report.tryAnotherScan : t.report.newScan}
          </Link>

          <button
            type="button"
            disabled={savingToggle}
            onClick={() => void handleToggleSave()}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787] disabled:opacity-60"
          >
            {scan.is_saved ? t.report.savedUnsave : t.report.saveReport}
          </button>
        </div>

        {justSaved && scan.is_saved && (
          <p className="mt-3 text-[13px] font-medium text-[#166534]">
            {t.report.savedConfirmation}
          </p>
        )}
      </main>
    </div>
  );
}
