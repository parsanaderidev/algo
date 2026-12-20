"use client";

import { useSyncExternalStore } from "react";
import { DICTIONARIES, type Dictionary, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "algo-lang";
const listeners = new Set<() => void>();

function getStoredLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === "fa" ? "fa" : "en";
  } catch {
    return "en";
  }
}

function applyLocaleToDocument(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "fa" ? "rtl" : "ltr";
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      applyLocaleToDocument(getStoredLocale());
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Locale {
  return getStoredLocale();
}

function getServerSnapshot(): Locale {
  return "en";
}

export function setAppLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }
  applyLocaleToDocument(locale);
  listeners.forEach((listener) => listener());
}

export function useLanguage(): {
  locale: Locale;
  t: Dictionary;
  isRtl: boolean;
  toggleLocale: () => void;
} {
  const locale = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const toggleLocale = () => {
    setAppLocale(locale === "en" ? "fa" : "en");
  };

  return {
    locale,
    t: DICTIONARIES[locale],
    isRtl: locale === "fa",
    toggleLocale,
  };
}
