"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getDictionary,
  getDirection,
  type TranslationDictionary,
} from "@/lib/i18n";
import type { AppLanguage, Profile } from "@/types/database";

interface AuthCapabilities {
  emailEnabled: boolean;
  googleEnabled: boolean;
  anonymousEnabled: boolean;
  loaded: boolean;
}

interface TrustLensContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isGuest: boolean;
  isAuthLoading: boolean;
  language: AppLanguage;
  dir: "ltr" | "rtl";
  t: TranslationDictionary;
  authCapabilities: AuthCapabilities;
  scanCount: number;
  setLanguage: (lang: AppLanguage, persistToProfile?: boolean) => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshScanCount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const STORAGE_LANG_KEY = "trustlens_preferred_language";

const TrustLensContext = createContext<TrustLensContextValue | undefined>(
  undefined
);

function isValidLang(value: unknown): value is AppLanguage {
  return value === "ar" || value === "ku" || value === "en";
}

export function TrustLensProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [scanCount, setScanCount] = useState(0);
  const [authCapabilities, setAuthCapabilities] = useState<AuthCapabilities>({
    emailEnabled: true,
    googleEnabled: false,
    anonymousEnabled: false,
    loaded: false,
  });

  // Sync HTML lang and dir attributes whenever language changes.
  useEffect(() => {
    const dir = getDirection(language);
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language]);

  // Restore saved local language asynchronously after mount.
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
        if (isValidLang(saved)) {
          setLanguageState(saved);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Inspect live Supabase Auth provider settings.
  useEffect(() => {
    let active = true;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return;

    fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.external) return;
        setAuthCapabilities({
          emailEnabled: Boolean(data.external.email ?? true),
          googleEnabled: Boolean(data.external.google),
          anonymousEnabled: Boolean(data.external.anonymous_users),
          loaded: true,
        });
      })
      .catch(() => {
        if (active) {
          setAuthCapabilities((prev) => ({ ...prev, loaded: true }));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchProfileAndCount = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        setProfile(null);
        setScanCount(0);
        return;
      }

      const [profileRes, countRes] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, display_name, avatar_url, preferred_language, is_guest, created_at, updated_at"
          )
          .eq("id", currentUser.id)
          .maybeSingle(),
        supabase
          .from("scans")
          .select("id", { count: "exact", head: true })
          .eq("user_id", currentUser.id),
      ]);

      if (!profileRes.error && profileRes.data) {
        const p = profileRes.data as Profile;
        setProfile(p);

        // Apply profile preferred_language if valid, unless the user explicitly chose one locally while logged out just now.
        let localLang: string | null = null;
        try {
          localLang = window.localStorage.getItem(STORAGE_LANG_KEY);
        } catch {
          localLang = null;
        }
        if (isValidLang(p.preferred_language) && !localLang) {
          setLanguageState(p.preferred_language);
        } else if (isValidLang(p.preferred_language) && isValidLang(localLang)) {
          setLanguageState(p.preferred_language);
          try {
            window.localStorage.setItem(STORAGE_LANG_KEY, p.preferred_language);
          } catch {
            // ignore
          }
        }
      } else {
        setProfile(null);
      }

      if (!countRes.error && typeof countRes.count === "number") {
        setScanCount(countRes.count);
      }
    },
    [supabase]
  );

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        await fetchProfileAndCount(currentSession?.user ?? null);
        if (mounted) setIsAuthLoading(false);
      })
      .catch(() => {
        if (mounted) setIsAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      await fetchProfileAndCount(newSession?.user ?? null);
      if (mounted) setIsAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, fetchProfileAndCount]);

  const setLanguage = useCallback(
    async (lang: AppLanguage, persistToProfile = true) => {
      setLanguageState(lang);
      try {
        window.localStorage.setItem(STORAGE_LANG_KEY, lang);
      } catch {
        // ignore
      }

      if (persistToProfile && user) {
        const { error } = await supabase
          .from("profiles")
          .update({ preferred_language: lang })
          .eq("id", user.id);

        if (!error) {
          setProfile((prev) =>
            prev ? { ...prev, preferred_language: lang } : prev
          );
        }
      }
    },
    [supabase, user]
  );

  const refreshProfile = useCallback(async () => {
    await fetchProfileAndCount(user);
  }, [fetchProfileAndCount, user]);

  const refreshScanCount = useCallback(async () => {
    if (!user) {
      setScanCount(0);
      return;
    }
    const { count, error } = await supabase
      .from("scans")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);
    if (!error && typeof count === "number") {
      setScanCount(count);
    }
  }, [supabase, user]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setScanCount(0);
  }, [supabase]);

  const isGuest = Boolean(
    user && (profile?.is_guest || user.is_anonymous === true)
  );

  const t = useMemo(() => getDictionary(language), [language]);
  const dir = useMemo(() => getDirection(language), [language]);

  const value = useMemo<TrustLensContextValue>(
    () => ({
      user,
      session,
      profile,
      isGuest,
      isAuthLoading,
      language,
      dir,
      t,
      authCapabilities,
      scanCount,
      setLanguage,
      refreshProfile,
      refreshScanCount,
      signOut,
    }),
    [
      user,
      session,
      profile,
      isGuest,
      isAuthLoading,
      language,
      dir,
      t,
      authCapabilities,
      scanCount,
      setLanguage,
      refreshProfile,
      refreshScanCount,
      signOut,
    ]
  );

  return (
    <TrustLensContext.Provider value={value}>
      {children}
    </TrustLensContext.Provider>
  );
}

export function useTrustLens(): TrustLensContextValue {
  const ctx = useContext(TrustLensContext);
  if (!ctx) {
    throw new Error("useTrustLens must be used inside TrustLensProvider");
  }
  return ctx;
}
