"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Check } from "lucide-react";
import { useTrustLens } from "@/context/TrustLensContext";
import { languageOptions } from "@/lib/i18n";
import { TrustLensLogo } from "./TrustLensLogo";

interface NavbarProps {
  mode?: "main" | "auth-login" | "auth-signup" | "auth-back";
}

export function Navbar({ mode = "main" }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    profile,
    isGuest,
    isAuthLoading,
    language,
    t,
    scanCount,
    setLanguage,
    signOut,
  } = useTrustLens();

  const [accountOpenPath, setAccountOpenPath] = useState<string | null>(null);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [langExpanded, setLangExpanded] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const accountOpen = accountOpenPath === pathname;
  const mobileMenuOpen = mobileMenuPath === pathname;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountOpenPath(null);
        setLangExpanded(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSignOut = async () => {
    setAccountOpenPath(null);
    setMobileMenuPath(null);
    await signOut();
    router.push("/");
  };

  if (mode !== "main") {
    return (
      <header className="w-full border-b border-[#E5EAF1] bg-white">
        <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between px-5 sm:px-8">
          <TrustLensLogo href="/" />
          {mode === "auth-login" && (
            <div className="flex items-center gap-2 text-[14px]">
              <span className="hidden text-[#526071] sm:inline">
                {t.auth.newToTrustLens}
              </span>
              <Link
                href="/signup"
                className="font-semibold text-[#0B56A4] hover:underline"
              >
                {t.common.signUp}
              </Link>
            </div>
          )}
          {mode === "auth-signup" && (
            <div className="flex items-center gap-2 text-[14px]">
              <span className="hidden text-[#526071] sm:inline">
                {t.auth.alreadyHaveAccount}
              </span>
              <Link
                href="/login"
                className="font-semibold text-[#0B56A4] hover:underline"
              >
                {t.common.logIn}
              </Link>
            </div>
          )}
          {mode === "auth-back" && (
            <Link
              href="/login"
              className="rounded-lg border border-[#D5DCE6] bg-white px-4 py-2 text-[13px] font-semibold text-[#0B56A4] transition hover:bg-[#F8FAFC]"
            >
              {t.common.backToLogin}
            </Link>
          )}
        </div>
      </header>
    );
  }

  const isHome = pathname === "/";
  const isScan =
    pathname.startsWith("/scan") || pathname.startsWith("/report");
  const isAwareness = pathname.startsWith("/awareness");
  const isHistory = pathname.startsWith("/history");

  const displayName = isGuest
    ? t.common.guest
    : profile?.display_name?.trim() ||
      (user?.email ? user.email.split("@")[0] : t.common.myAccount);

  const currentLangOption =
    languageOptions.find((l) => l.code === language) ?? languageOptions[0];

  const navLinks = [
    { href: "/", label: t.nav.home, active: isHome },
    { href: "/scan", label: t.nav.scan, active: isScan },
    { href: "/awareness", label: t.nav.awareness, active: isAwareness },
    { href: "/history", label: t.nav.history, active: isHistory },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-[#E5EAF1] bg-white">
        <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between px-5 sm:px-8">
          <TrustLensLogo href="/" />

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-6 md:flex">
            <nav className="flex items-center gap-1" aria-label="Main Navigation">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    item.active
                      ? isAwareness
                        ? "rounded-lg bg-[#EAF2FB] px-3.5 py-2 text-[14px] font-semibold text-[#0B56A4]"
                        : "px-3.5 py-2 text-[14px] font-semibold text-[#0B56A4]"
                      : "rounded-lg px-3.5 py-2 text-[14px] font-medium text-[#334155] transition hover:text-[#0B56A4]"
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {isAuthLoading ? (
              <div className="h-10 w-[96px] animate-pulse rounded-lg bg-[#EAF2FB]" />
            ) : !user ? (
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B56A4] px-5 text-[14px] font-semibold text-white transition hover:bg-[#094787]"
              >
                {t.common.signIn}
              </Link>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() =>
                    setAccountOpenPath((prev) =>
                      prev === pathname ? null : pathname
                    )
                  }
                  aria-expanded={accountOpen}
                  className={
                    accountOpen
                      ? "inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#EAF2FB] px-4 text-[14px] font-semibold text-[#0B56A4] transition"
                      : "inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0B56A4] px-4 text-[14px] font-semibold text-white transition hover:bg-[#094787]"
                  }
                >
                  {profile?.avatar_url && !isGuest ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={displayName}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : null}
                  <span className="max-w-[130px] truncate">{displayName}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-85" />
                </button>

                {accountOpen && (
                  <div className="absolute end-0 top-12 z-50 w-[264px] rounded-xl border border-[#DCE3EC] bg-white p-4 shadow-lg">
                    {isGuest ? (
                      <div className="space-y-3">
                        <div className="border-b border-[#E5EAF1] pb-3">
                          <p className="text-[15px] font-bold text-[#0F172A]">
                            {t.common.guestAccount}
                          </p>
                          <p className="mt-0.5 text-[13px] text-[#526071]">
                            {t.nav.guestSessionsCount(scanCount)}
                          </p>
                        </div>
                        <Link
                          href="/upgrade"
                          className="flex h-10 w-full items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white transition hover:bg-[#094787]"
                        >
                          {t.common.upgradeAccount}
                        </Link>
                        <p className="text-center text-[12px] text-[#526071]">
                          {t.nav.upgradeHint}
                        </p>
                        <div className="border-t border-[#E5EAF1] pt-2 text-center">
                          <Link
                            href="/profile"
                            className="block py-2 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                          >
                            {t.nav.profileSettings}
                          </Link>
                          <Link
                            href="/history"
                            className="block py-2 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                          >
                            {t.nav.scanHistory}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setLangExpanded((v) => !v)}
                            className="block w-full py-2 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                          >
                            {currentLangOption.nativeName} · {currentLangOption.code}
                          </button>
                          {langExpanded && (
                            <div className="mt-1 space-y-1 rounded-lg bg-[#F8FAFC] p-1.5">
                              {languageOptions.map((opt) => (
                                <button
                                  key={opt.code}
                                  type="button"
                                  onClick={() => {
                                    void setLanguage(opt.code, true);
                                    setLangExpanded(false);
                                  }}
                                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-[#EAF2FB]"
                                >
                                  <span>
                                    {opt.nativeName} · {opt.code}
                                  </span>
                                  {language === opt.code && (
                                    <Check className="h-3.5 w-3.5 text-[#0B56A4]" />
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="border-t border-[#E5EAF1] pt-2 text-center">
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full py-1.5 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                          >
                            {t.nav.endGuestSession}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-center">
                        <div className="border-b border-[#E5EAF1] pb-3 text-start">
                          <p className="truncate text-[15px] font-bold text-[#0F172A]">
                            {displayName}
                          </p>
                          {user.email && (
                            <p className="truncate text-[13px] text-[#526071]">
                              {user.email}
                            </p>
                          )}
                        </div>
                        <Link
                          href="/profile"
                          className="block py-2 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                        >
                          {t.nav.profileSettings}
                        </Link>
                        <Link
                          href="/history"
                          className="block py-2 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                        >
                          {t.nav.scanHistory}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setLangExpanded((v) => !v)}
                          className="block w-full py-2 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                        >
                          {currentLangOption.nativeName} · {currentLangOption.code}
                        </button>
                        {langExpanded && (
                          <div className="space-y-1 rounded-lg bg-[#F8FAFC] p-1.5 text-start">
                            {languageOptions.map((opt) => (
                              <button
                                key={opt.code}
                                type="button"
                                onClick={() => {
                                  void setLanguage(opt.code, true);
                                  setLangExpanded(false);
                                }}
                                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-[#EAF2FB]"
                              >
                                <span>
                                  {opt.nativeName} · {opt.code}
                                </span>
                                {language === opt.code && (
                                  <Check className="h-3.5 w-3.5 text-[#0B56A4]" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="border-t border-[#E5EAF1] pt-2">
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full py-1.5 text-[14px] font-semibold text-[#0B56A4] hover:underline"
                          >
                            {t.common.logOut}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuPath(pathname)}
            className="inline-flex items-center justify-center rounded-lg border border-[#D5DCE6] bg-white px-3.5 py-2 text-[14px] font-semibold text-[#0B56A4] md:hidden"
          >
            {t.common.menu}
          </button>
        </div>
      </header>

      {/* Mobile Fullscreen Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white md:hidden">
          <div className="flex h-[68px] items-center justify-between border-b border-[#E5EAF1] px-5">
            <TrustLensLogo href="/" />
            <button
              type="button"
              onClick={() => setMobileMenuPath(null)}
              className="text-[14px] font-semibold text-[#0B56A4]"
            >
              {t.common.close}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            {user ? (
              <div className="mb-6">
                <p className="text-[22px] font-bold text-[#0F172A]">
                  {isGuest ? t.common.guestAccount : displayName}
                </p>
                <p className="mt-1 text-[14px] text-[#526071]">
                  {isGuest
                    ? t.nav.guestSessionsCount(scanCount)
                    : t.common.signedIn}
                </p>
                {isGuest && (
                  <Link
                    href="/upgrade"
                    onClick={() => setMobileMenuPath(null)}
                    className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white"
                  >
                    {t.common.upgradeAccount}
                  </Link>
                )}
              </div>
            ) : (
              <div className="mb-6">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuPath(null)}
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#0B56A4] text-[14px] font-semibold text-white"
                >
                  {t.common.signIn}
                </Link>
              </div>
            )}

            <nav className="space-y-4">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuPath(null)}
                  className={`block text-[17px] font-semibold ${
                    item.active ? "text-[#0B56A4]" : "text-[#0F172A]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {user && (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuPath(null)}
                  className={`block text-[17px] font-semibold ${
                    pathname.startsWith("/profile")
                      ? "text-[#0B56A4]"
                      : "text-[#0F172A]"
                  }`}
                >
                  {t.nav.profileSettings}
                </Link>
              )}
            </nav>

            <div className="mt-8 border-t border-[#E5EAF1] pt-6">
              <p className="mb-4 text-[13px] font-medium text-[#526071]">
                {t.common.language}
              </p>
              <div className="space-y-4">
                {languageOptions.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => void setLanguage(opt.code, true)}
                    className="flex w-full items-center gap-2 text-start text-[16px] font-semibold text-[#0B56A4]"
                  >
                    <span>{opt.nativeName}</span>
                    {language === opt.code && <Check className="h-4 w-4" />}
                  </button>
                ))}
              </div>
            </div>

            {user && (
              <div className="mt-8">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[16px] font-semibold text-[#B91C1C]"
                >
                  {isGuest ? t.nav.endGuestSession : t.common.logOut}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
