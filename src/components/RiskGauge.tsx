"use client";

import React from "react";
import type { RiskLevel } from "@/types/database";

interface RiskGaugeProps {
  score: number | null;
  riskLevel: RiskLevel;
  label: string;
}

export function RiskGauge({ score, riskLevel, label }: RiskGaugeProps) {
  const isUnknown = riskLevel === "unknown" || score === null;
  const clamped = isUnknown ? 0 : Math.max(0, Math.min(100, score));
  const size = 112;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const showArc = !isUnknown && clamped > 0;
  const ringBg = isUnknown ? "#FFFFFF" : "#FFFFFF";

  return (
    <div
      className="relative flex h-[112px] w-[112px] shrink-0 items-center justify-center rounded-full"
      style={{ backgroundColor: ringBg }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isUnknown ? "#FFFFFF" : "#E5EBF3"}
          strokeWidth={stroke}
        />
        {showArc && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#0B56A4"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[24px] font-extrabold leading-none text-[#0F172A]">
          {isUnknown ? "—" : `${clamped}%`}
        </span>
        <span className="mt-1 text-[11px] font-medium text-[#526071]">
          {label}
        </span>
      </div>
    </div>
  );
}
