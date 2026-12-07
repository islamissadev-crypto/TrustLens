"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useTrustLens } from "@/context/TrustLensContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { languageOptions } from "@/lib/i18n";
import type { AppLanguage } from "@/types/database";

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    user,
    profile,
    isGuest,
    isAuthLoading,
    language,
    t,
    scanCount,
    setLanguage,
    refreshProfile,
    signOut,
  } = useTrustLens();
  const supabase = getSupabaseBrowserClient();

  const [draftDisplayName, setDraftDisplayName] = useState<string | null>(null);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null | undefined>(
    undefined
  );
  const [draftLang, setDraftLang] = useState<AppLanguage | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const displayName = draftDisplayName ?? profile?.display_name ?? "";
  const avatarUrl =
    draftAvatarUrl !== undefined
      ? draftAvatarUrl
      : (profile?.avatar_url ?? null);
  const selectedLang =
    draftLang ?? profile?.preferred_language ?? language;

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login?next=/profile");
    }
  }, [isAuthLoading, user, router]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      setDraftAvatarUrl(dataUrl);
    } catch {
      setErrorMsg(t.scan.validationFileType);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim() || null,
        avatar_url: avatarUrl,
        preferred_language: selectedLang,
      })
      .eq("id", user.id);

    if (error) {
      setSaving(false);
      setErrorMsg(t.profile.saveError);
      return;
    }

    await setLanguage(selectedLang, false);
    await refreshProfile();
    setSaving(false);
    setStatusMsg(t.profile.savedSuccess);
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/");
  };

  if (isAuthLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar mode="main" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar mode="main" />

      <main className="mx-auto w-full max-w-[520px] flex-1 px-5 py-10">
        <h1 className="text-[30px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
          {isGuest ? t.profile.guestTitle : t.profile.title}
        </h1>
        <p className="mt-1.5 text-[14px] text-[#526071]">
          {isGuest ? t.profile.guestSubtitle : t.profile.subtitle}
        </p>

        {isGuest && (
          <div className="mt-6 rounded-xl bg-[#EAF2FB] p-5">
            <p className="text-[13px] font-bold text-[#0B56A4]">
              {t.profile.guestBannerTitle}
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#0B56A4]">
              {t.profile.guestBannerDesc(scanCount)}
            </p>
            <Link
              href="/upgrade"
              className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
            >
              {t.common.upgradeAccount}
            </Link>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-7 space-y-5">
          {!isGuest && (
            <div>
              <p className="text-[13px] font-semibold text-[#0F172A]">
                {t.profile.profilePhotoLabel}
              </p>
              <p className="mt-1 text-[13px] text-[#526071]">
                {t.profile.profilePhotoHint}
              </p>

              <div className="mt-3 flex items-center gap-3">
                {avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={displayName || "Avatar"}
                    className="h-11 w-11 rounded-full border border-[#DCE3EC] object-cover"
                  />
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-11 flex-1 rounded-lg border border-[#D5DCE6] bg-white px-4 text-[14px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
                >
                  {avatarUrl ? t.profile.changePhoto : t.profile.addPhoto}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setDraftAvatarUrl(null)}
                    className="h-11 rounded-lg border border-[#D5DCE6] bg-white px-4 text-[13px] font-semibold text-[#B91C1C] transition hover:bg-[#FDF2F2]"
                  >
                    {t.profile.removePhoto}
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
            >
              {t.profile.displayNameLabel}
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDraftDisplayName(e.target.value)}
              placeholder={
                isGuest ? t.common.guest : t.profile.displayNamePlaceholder
              }
              className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#8A94A6] focus:border-[#0B56A4] focus:outline-none"
            />
          </div>

          {!isGuest && (
            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-[13px] font-semibold text-[#0F172A]"
              >
                {t.profile.emailAddressLabel}
              </label>
              <input
                id="profile-email"
                type="email"
                readOnly
                value={user.email || ""}
                className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-[14px] text-[#526071] focus:outline-none"
              />
            </div>
          )}

          <div>
            <p className="text-[13px] font-semibold text-[#0F172A]">
              {t.profile.languageLabel}
            </p>
            <p className="mt-1 text-[13px] text-[#526071]">
              {t.profile.languageHint}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {languageOptions.map((opt) => {
                const active = selectedLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setDraftLang(opt.code)}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border text-[13px] font-semibold transition ${
                      active
                        ? "border-[#D5E4F7] bg-[#EAF2FB] text-[#0B56A4]"
                        : "border-[#D5DCE6] bg-white text-[#0B56A4] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <span>
                      {opt.nativeName} · {opt.code}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {statusMsg && (
            <p className="text-[13px] font-medium text-[#166534]">
              {statusMsg}
            </p>
          )}
          {errorMsg && (
            <p className="text-[13px] font-medium text-[#B91C1C]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787] disabled:opacity-60"
          >
            {saving ? t.profile.saving : t.profile.saveChanges}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={handleLogout}
            className="text-[14px] font-semibold text-[#0B56A4] hover:underline"
          >
            {t.common.logOut}
          </button>
        </div>
      </main>
    </div>
  );
}
