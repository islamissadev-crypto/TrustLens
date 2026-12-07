"use client";

import React from "react";
import type { RiskLevel } from "@/types/database";
import { useTrustLens } from "@/context/TrustLensContext";

export function RiskBadge({
  riskLevel,
  isFailed = false,
}: {
  riskLevel?: RiskLevel | null;
  isFailed?: boolean;
}) {
  const { t } = useTrustLens();

  if (isFailed) {
    return (
      <span className="inline-flex items-center rounded-md bg-[#EEF2F6] px-2.5 py-1 text-[12px] font-semibold text-[#475569]">
        {t.history.failedBadge}
      </span>
    );
  }

  switch (riskLevel) {
    case "dangerous":
      return (
        <span className="inline-flex items-center rounded-md bg-[#FDECEC] px-2.5 py-1 text-[12px] font-semibold text-[#991B1B]">
          {t.report.riskLabels.dangerous}
        </span>
      );
    case "suspicious":
      return (
        <span className="inline-flex items-center rounded-md bg-[#FEF3D6] px-2.5 py-1 text-[12px] font-semibold text-[#92400E]">
          {t.report.riskLabels.suspicious}
        </span>
      );
    case "safe":
      return (
        <span className="inline-flex items-center rounded-md bg-[#E6F4EC] px-2.5 py-1 text-[12px] font-semibold text-[#166534]">
          {t.report.riskLabels.safe}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md border border-[#DCE3EC] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#334155]">
          {t.report.riskLabels.unknown}
        </span>
      );
  }
}
