import type { AppLanguage } from "@/types/database";
import type { TranslationDictionary } from "./types";
import { en } from "./en";
import { ar } from "./ar";
import { ku } from "./ku";

export type { TranslationDictionary };

export const dictionaries: Record<AppLanguage, TranslationDictionary> = {
  en,
  ar,
  ku,
};

export const languageOptions: Array<{
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  dir: "ltr" | "rtl";
}> = [
  { code: "en", nativeName: "English", englishName: "English", dir: "ltr" },
  { code: "ar", nativeName: "العربية", englishName: "Arabic", dir: "rtl" },
  { code: "ku", nativeName: "کوردی", englishName: "Kurdish", dir: "rtl" },
];

export function isRtlLanguage(lang: AppLanguage): boolean {
  return lang === "ar" || lang === "ku";
}

export function getDirection(lang: AppLanguage): "ltr" | "rtl" {
  return isRtlLanguage(lang) ? "rtl" : "ltr";
}

export function getDictionary(lang: AppLanguage): TranslationDictionary {
  return dictionaries[lang] || en;
}

export function formatDate(dateIso: string, lang: AppLanguage): string {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return dateIso;
  const locale = lang === "ar" ? "ar-IQ" : lang === "ku" ? "ckb-IQ" : "en-GB";
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
}

export function formatDateTime(
  dateIso: string,
  lang: AppLanguage
): { date: string; time: string } {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return { date: dateIso, time: "" };
  const locale = lang === "ar" ? "ar-IQ" : lang === "ku" ? "ckb-IQ" : "en-GB";
  try {
    return {
      date: new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date),
      time: new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(date),
    };
  } catch {
    return {
      date: date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      time: date.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    };
  }
}
