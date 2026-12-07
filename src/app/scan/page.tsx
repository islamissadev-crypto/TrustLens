"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import {
  Link2,
  MessageSquare,
  Image as ImageIcon,
  FileText,
  Mail,
  QrCode,
  Search,
  Check,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import type { AnalyzeScanResponse, ScanInputType } from "@/types/database";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

async function decodeQrFromFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        URL.revokeObjectURL(url);
        resolve(code?.data ?? null);
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

type ScanViewState = "input" | "analyzing" | "failed";

export default function ScanPage() {
  const router = useRouter();
  const { user, session, isGuest, t, refreshScanCount } = useTrustLens();

  const imageInputRef = useRef<HTMLInputElement>(null);
  const qrInputRef = useRef<HTMLInputElement>(null);

  const [selectedType, setSelectedType] = useState<ScanInputType>("url");
  const [viewState, setViewState] = useState<ScanViewState>("input");
  const [activeStep, setActiveStep] = useState(0);

  // Text-based inputs
  const [urlValue, setUrlValue] = useState("");
  const [messageValue, setMessageValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const [emailSender, setEmailSender] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");

  // Image / QR state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedImageKey, setUploadedImageKey] = useState<string | null>(null);
  const [decodedQrContent, setDecodedQrContent] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);

  // Validation & error state
  const [validationError, setValidationError] = useState<string | null>(null);

  const typeCards: Array<{
    type: ScanInputType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { type: "url", label: t.scan.types.url, icon: Link2 },
    { type: "message", label: t.scan.types.message, icon: MessageSquare },
    { type: "image", label: t.scan.types.image, icon: ImageIcon },
    { type: "text", label: t.scan.types.text, icon: FileText },
    { type: "email", label: t.scan.types.email, icon: Mail },
    { type: "qr", label: t.scan.types.qr, icon: QrCode },
  ];

  const handleTypeSelect = (type: ScanInputType) => {
    setSelectedType(type);
    setValidationError(null);
    setUploadFailed(false);
    if (type !== "image" && type !== "qr") {
      setSelectedFile(null);
      setUploadedImageKey(null);
      setDecodedQrContent(null);
    }
  };

  const uploadFileToB2 = async (file: File) => {
    if (!session?.access_token) {
      setValidationError(t.scan.authRequiredDesc);
      return;
    }

    setIsUploading(true);
    setUploadFailed(false);
    setValidationError(null);

    try {
      const presignRes = await fetch("/api/edge/create-image-upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content_type: file.type,
          content_length: file.size,
        }),
      });

      if (!presignRes.ok) {
        throw new Error("PRESIGN_FAILED");
      }

      const presignData = await presignRes.json();
      const uploadUrl: string | undefined =
        presignData.upload_url || presignData.uploadUrl || presignData.url;
      const imageKey: string | undefined =
        presignData.object_key ||
        presignData.image_key ||
        presignData.imageKey ||
        presignData.key;

      if (!uploadUrl || !imageKey) {
        throw new Error("INVALID_PRESIGN_RESPONSE");
      }

      const uploadHeaders: Record<string, string> = {
        "Content-Type": file.type,
        ...(presignData.required_headers || presignData.headers || {}),
      };
      if (presignData.authorizationToken && !uploadHeaders.Authorization) {
        uploadHeaders.Authorization = presignData.authorizationToken;
      }

      const uploadRes = await fetch(uploadUrl, {
        method: presignData.method || "PUT",
        headers: uploadHeaders,
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error("B2_UPLOAD_FAILED");
      }

      setUploadedImageKey(imageKey);
      setIsUploading(false);
    } catch {
      setIsUploading(false);
      setUploadFailed(true);
    }
  };

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    setValidationError(null);
    setUploadFailed(false);
    setUploadedImageKey(null);

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setValidationError(t.scan.validationFileType);
      return;
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      setValidationError(t.scan.validationFileSize);
      return;
    }

    setSelectedFile(file);

    if (selectedType === "qr") {
      const decoded = await decodeQrFromFile(file);
      setDecodedQrContent(decoded);
    } else {
      setDecodedQrContent(null);
    }

    if (session?.access_token) {
      await uploadFileToB2(file);
    }
  };

  const canAnalyze = (() => {
    if (!user) return true;
    switch (selectedType) {
      case "url":
        return urlValue.trim().length > 0;
      case "message":
        return messageValue.trim().length > 0;
      case "text":
        return textValue.trim().length > 0;
      case "email":
        return (
          emailSender.trim().length > 0 ||
          emailSubject.trim().length > 0 ||
          emailBody.trim().length > 0
        );
      case "image":
      case "qr":
        return Boolean(selectedFile) && !isUploading && !uploadFailed;
      default:
        return false;
    }
  })();

  const runAnalysis = async () => {
    setValidationError(null);

    if (!user || !session?.access_token) {
      router.push("/login?next=/scan");
      return;
    }

    // Validate inputs
    let contentText = "";
    if (selectedType === "url") {
      const trimmed = urlValue.trim();
      if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) {
        setValidationError(t.scan.urlInvalidError);
        return;
      }
      contentText = trimmed;
    } else if (selectedType === "message") {
      contentText = messageValue.trim();
      if (!contentText) {
        setValidationError(t.scan.validationRequired);
        return;
      }
      if (contentText.length > 10000) {
        setValidationError(t.scan.validationMaxLen);
        return;
      }
    } else if (selectedType === "text") {
      contentText = textValue.trim();
      if (!contentText) {
        setValidationError(t.scan.validationRequired);
        return;
      }
      if (contentText.length > 10000) {
        setValidationError(t.scan.validationMaxLen);
        return;
      }
    } else if (selectedType === "email") {
      const parts = [
        emailSender.trim() ? `From: ${emailSender.trim()}` : "",
        emailSubject.trim() ? `Subject: ${emailSubject.trim()}` : "",
        emailBody.trim(),
      ].filter(Boolean);
      contentText = parts.join("\n\n");
      if (!contentText) {
        setValidationError(t.scan.validationRequired);
        return;
      }
      if (contentText.length > 10000) {
        setValidationError(t.scan.validationMaxLen);
        return;
      }
    } else if (selectedType === "image" || selectedType === "qr") {
      if (!selectedFile) {
        setValidationError(t.scan.validationRequired);
        return;
      }
    }

    setViewState("analyzing");
    setActiveStep(0);

    const stepTimers = [
      setTimeout(() => setActiveStep(1), 650),
      setTimeout(() => setActiveStep(2), 1450),
      setTimeout(() => setActiveStep(3), 2400),
    ];

    try {
      let res: Response;

      if (selectedType === "image" || selectedType === "qr") {
        // If user selected a QR image that decoded cleanly and B2 upload wasn't completed,
        // or if B2 upload succeeded, call analyze-image (falling back to analyze-scan for decoded QR text if analyze-image is unavailable).
        if (uploadedImageKey && selectedFile) {
          res = await fetch("/api/edge/analyze-image", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              input_type: selectedType,
              image_key: uploadedImageKey,
              image_mime: selectedFile.type,
              image_size_bytes: selectedFile.size,
              content_text: decodedQrContent || undefined,
            }),
          });
        } else if (selectedType === "qr" && decodedQrContent) {
          res = await fetch("/api/edge/analyze-scan", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              input_type: "qr",
              content_text: decodedQrContent,
            }),
          });
        } else {
          throw new Error("UPLOAD_REQUIRED");
        }
      } else {
        res = await fetch("/api/edge/analyze-scan", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            input_type: selectedType,
            content_text: contentText,
          }),
        });
      }

      const data = (await res.json()) as AnalyzeScanResponse;
      stepTimers.forEach(clearTimeout);

      if (!res.ok || !data.success || !data.scan_id) {
        setViewState("failed");
        return;
      }

      await refreshScanCount();
      router.push(`/report/${data.scan_id}`);
    } catch {
      stepTimers.forEach(clearTimeout);
      setViewState("failed");
    }
  };

  if (viewState === "analyzing") {
    const steps = [
      t.scan.steps.checkingInput,
      t.scan.steps.scanningThreats,
      t.scan.steps.aiAnalysis,
      t.scan.steps.generatingReport,
    ];

    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />

        <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col items-center justify-center px-5 py-12 text-center">
          <div className="relative flex h-[112px] w-[112px] items-center justify-center">
            <svg
              width="112"
              height="112"
              viewBox="0 0 112 112"
              className="animate-trustlens-spin"
              aria-hidden="true"
            >
              <circle
                cx="56"
                cy="56"
                r="48"
                fill="none"
                stroke="#EAF2FB"
                strokeWidth="7"
              />
              <circle
                cx="56"
                cy="56"
                r="48"
                fill="none"
                stroke="#0B56A4"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray="301.59"
                strokeDashoffset="110"
              />
            </svg>
            <div className="absolute flex items-center justify-center">
              <svg
                width="36"
                height="40"
                viewBox="0 0 88 96"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M44 4L10 18V45C10 66.5 24.5 85.8 44 92C63.5 85.8 78 66.5 78 45V18L44 4Z"
                  fill="#0B56A4"
                />
                <path
                  d="M32 48L40 56L57 38"
                  stroke="white"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <h1 className="mt-6 text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.scan.analyzingTitle}
          </h1>

          <div className="mt-7 w-full rounded-xl border border-[#DCE3EC] bg-white text-start">
            {steps.map((label, idx) => {
              const done = idx < activeStep;
              const current = idx === activeStep;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-3.5 px-5 py-4 ${
                    idx < steps.length - 1 ? "border-b border-[#E5EAF1]" : ""
                  }`}
                >
                  {done ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B56A4] text-white">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                  ) : current ? (
                    <span className="h-6 w-6 shrink-0 animate-trustlens-spin rounded-full border-2 border-[#DCE3EC] border-t-[#0B56A4]" />
                  ) : (
                    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[#DCE3EC]" />
                  )}
                  <span
                    className={`text-[14px] ${
                      done
                        ? "font-semibold text-[#0F172A]"
                        : current
                          ? "font-semibold text-[#0B56A4]"
                          : "font-medium text-[#526071]"
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="mt-5 text-[13px] text-[#526071] md:hidden">
            {t.scan.analyzingKeepOpen}
          </p>
        </main>
      </div>
    );
  }

  if (viewState === "failed") {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />

        <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center px-5 py-12 text-center">
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.scan.failedTitle}
          </h1>
          <p className="mt-2 text-[14px] text-[#526071]">
            {t.scan.failedSubtitle}
          </p>

          <div className="mt-6 w-full rounded-xl border border-[#F5C2C7] bg-[#FDF2F2] p-5 text-start">
            <p className="text-[14px] font-bold text-[#991B1B]">
              {t.scan.failedBannerTitle}
            </p>
            <p className="mt-1 text-[13px] text-[#991B1B]">
              {t.scan.failedBannerDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void runAnalysis()}
            className="mt-6 h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
          >
            {t.scan.retryScan}
          </button>

          <button
            type="button"
            onClick={() => setViewState("input")}
            className="mt-3 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
          >
            {t.scan.backToScan}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-10 sm:px-8">
        <div className="text-center">
          <h1 className="text-[30px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {t.scan.title}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#526071]">
            {t.scan.subtitle}
          </p>
        </div>

        {/* Content Type Cards */}
        <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {typeCards
            .filter(({ type }) => type !== "image" && type !== "qr")
            .map(({ type, label, icon: Icon }) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTypeSelect(type)}
                  className={`flex h-[82px] flex-col items-center justify-center gap-2 rounded-xl border text-[13px] font-semibold transition ${
                    active
                      ? "border-[#0B56A4] bg-[#0B56A4] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#CBD5E1]"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      active ? "text-white" : "text-[#0B56A4]"
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
        </div>

        {/* Input Panel */}
        <div className="mt-6">
          {selectedType === "url" && (
            <div>
              <label
                htmlFor="scan-url"
                className="mb-2 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.scan.urlLabel}
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0B56A4]" />
                <input
                  id="scan-url"
                  type="url"
                  value={urlValue}
                  onChange={(e) => {
                    setUrlValue(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder={t.scan.urlPlaceholder}
                  className={`h-11 w-full rounded-lg border bg-white ps-10 pe-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:outline-none ${
                    validationError
                      ? "border-[#B91C1C]"
                      : "border-[#D5DCE6] focus:border-[#0B56A4]"
                  }`}
                />
              </div>
            </div>
          )}

          {selectedType === "message" && (
            <div>
              <label
                htmlFor="scan-message"
                className="mb-2 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.scan.messageLabel}
              </label>
              <textarea
                id="scan-message"
                rows={4}
                value={messageValue}
                onChange={(e) => {
                  setMessageValue(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={t.scan.messagePlaceholder}
                className="w-full rounded-lg border border-[#D5DCE6] bg-white p-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
              />
            </div>
          )}

          {selectedType === "text" && (
            <div>
              <label
                htmlFor="scan-text"
                className="mb-2 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.scan.textLabel}
              </label>
              <textarea
                id="scan-text"
                rows={4}
                value={textValue}
                onChange={(e) => {
                  setTextValue(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={t.scan.textPlaceholder}
                className="w-full rounded-lg border border-[#D5DCE6] bg-white p-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
              />
            </div>
          )}

          {selectedType === "email" && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="scan-email-sender"
                  className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
                >
                  {t.scan.emailSenderLabel}
                </label>
                <input
                  id="scan-email-sender"
                  type="text"
                  value={emailSender}
                  onChange={(e) => setEmailSender(e.target.value)}
                  placeholder={t.scan.emailSenderPlaceholder}
                  className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="scan-email-subject"
                  className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
                >
                  {t.scan.emailSubjectLabel}
                </label>
                <input
                  id="scan-email-subject"
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder={t.scan.emailSubjectPlaceholder}
                  className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="scan-email-body"
                  className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
                >
                  {t.scan.emailBodyLabel}
                </label>
                <textarea
                  id="scan-email-body"
                  rows={4}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder={t.scan.emailBodyPlaceholder}
                  className="w-full rounded-lg border border-[#D5DCE6] bg-white p-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
                />
              </div>
            </div>
          )}

          {(selectedType === "image" || selectedType === "qr") && (
            <div className="space-y-4">
              <input
                ref={selectedType === "image" ? imageInputRef : qrInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileChosen(e.target.files?.[0])}
                className="hidden"
              />

              {uploadFailed ? (
                <div className="rounded-xl border border-[#F5C2C7] bg-[#FDF2F2] p-5">
                  <p className="text-[14px] font-bold text-[#991B1B]">
                    {t.scan.uploadFailedTitle}
                  </p>
                  <p className="mt-1 text-[13px] text-[#991B1B]">
                    {t.scan.uploadFailedDesc}
                  </p>
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        selectedFile && void uploadFileToB2(selectedFile)
                      }
                      className="h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
                    >
                      {t.scan.retryUpload}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        (selectedType === "image"
                          ? imageInputRef
                          : qrInputRef
                        ).current?.click()
                      }
                      className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
                    >
                      {t.scan.chooseAnotherImage}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                  <p className="text-[14px] font-bold text-[#0F172A]">
                    {selectedFile
                      ? selectedType === "image"
                        ? t.scan.imageUploadedTitle
                        : t.scan.qrUploadedTitle
                      : selectedType === "image"
                        ? t.scan.uploadImageTitle
                        : t.scan.uploadQrTitle}
                  </p>
                  <p className="mt-1 text-[13px] text-[#526071]">
                    {selectedFile
                      ? `${selectedFile.name} · ${
                          isUploading
                            ? "..."
                            : selectedType === "qr"
                              ? decodedQrContent
                                ? t.scan.qrCodeDetected
                                : t.scan.qrCodeNotDetected
                              : t.scan.imageReadyStatus
                        }`
                      : selectedType === "image"
                        ? t.scan.uploadImageSubtitle
                        : t.scan.uploadQrSubtitle}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      (selectedType === "image"
                        ? imageInputRef
                        : qrInputRef
                      ).current?.click()
                    }
                    className="mt-3.5 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F1F5F9]"
                  >
                    {selectedFile
                      ? t.scan.chooseAnotherImage
                      : selectedType === "image"
                        ? t.scan.chooseImage
                        : t.scan.chooseQrImage}
                  </button>

                  <p className="mt-3 text-[12px] text-[#526071]">
                    {t.scan.supportedFormatsHint}
                  </p>
                </div>
              )}

              {selectedType === "qr" && decodedQrContent && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[13px] font-bold text-[#0F172A]">
                    {t.scan.decodedQrTitle}
                  </p>
                  <p className="mt-1 break-all text-[13px] text-[#526071]">
                    {decodedQrContent}
                  </p>
                </div>
              )}
            </div>
          )}

          {validationError && (
            <p className="mt-2 text-[13px] font-medium text-[#B91C1C]">
              {validationError}
            </p>
          )}

          <button
            type="button"
            disabled={!canAnalyze || isUploading}
            onClick={() => void runAnalysis()}
            className={`mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-semibold transition ${
              canAnalyze && !isUploading
                ? "bg-[#0B56A4] text-white hover:bg-[#094787]"
                : "bg-[#E6EEF8] text-[#526071]"
            }`}
          >
            <Search className="h-4 w-4" />
            <span>{t.scan.analyzeButton}</span>
          </button>

          <p className="mt-4 text-center text-[12px] text-[#526071]">
            {isGuest ? (
              <>
                {t.scan.guestNote}{" "}
                <Link
                  href="/upgrade"
                  className="font-semibold text-[#0B56A4] hover:underline"
                >
                  {t.common.upgradeAccount}
                </Link>
              </>
            ) : (
              t.scan.privacyNote
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
