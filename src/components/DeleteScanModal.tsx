"use client";

import React from "react";
import { useTrustLens } from "@/context/TrustLensContext";

interface DeleteScanModalProps {
  open: boolean;
  scanTitle: string;
  scanMeta: string;
  isDeleting: boolean;
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteScanModal({
  open,
  scanTitle,
  scanMeta,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: DeleteScanModalProps) {
  const { t } = useTrustLens();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[660px] rounded-xl border border-[#DCE3EC] bg-white p-6 shadow-xl">
        <h2 className="text-[20px] font-bold text-[#0F172A]">
          {t.history.deleteModalTitle}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[#526071]">
          {t.history.deleteModalDesc(scanTitle)}
        </p>

        <div className="mt-4 rounded-xl bg-[#EAF2FB] px-4 py-3.5">
          <p className="truncate text-[14px] font-bold text-[#0F172A]">
            {scanTitle}
          </p>
          <p className="mt-1 text-[12px] text-[#526071]">{scanMeta}</p>
        </div>

        {errorMessage && (
          <p className="mt-3 text-[13px] font-medium text-[#B91C1C]">
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-5 text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC] disabled:opacity-60"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#A61B2B] px-5 text-[14px] font-semibold text-white transition hover:bg-[#8E1624] disabled:opacity-60"
          >
            {t.history.deleteModalConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
