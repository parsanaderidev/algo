"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

type Scheme = "light" | "dark";

function getSystemScheme(): Scheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredOverride(): Scheme | null {
  try {
    const val = localStorage.getItem("color-scheme");
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function applyMetaScheme(scheme: Scheme | null): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", scheme ?? "light dark");
  }
}

const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onMediaChange = () => callback();
  const onStorage = (event: StorageEvent) => {
    if (event.key === "color-scheme") {
      applyMetaScheme(getStoredOverride());
      callback();
    }
  };

  media.addEventListener("change", onMediaChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    media.removeEventListener("change", onMediaChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Scheme {
  return getStoredOverride() ?? getSystemScheme();
}

function getServerSnapshot(): Scheme | null {
  return null;
}

export function ThemeToggle() {
  const { t } = useLanguage();
  const resolved = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const handleToggle = () => {
    const system = getSystemScheme();
    const current = getStoredOverride() ?? system;
    const target: Scheme = current === "dark" ? "light" : "dark";

    try {
      if (target === system) {
        localStorage.removeItem("color-scheme");
        applyMetaScheme(null);
      } else {
        localStorage.setItem("color-scheme", target);
        applyMetaScheme(target);
      }
    } catch {
      applyMetaScheme(target);
    }

    notifyListeners();
  };

  const nextLabel =
    resolved === "dark"
      ? t.toggleThemeLight
      : resolved === "light"
        ? t.toggleThemeDark
        : t.toggleTheme;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={nextLabel}
      title={nextLabel}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      {resolved === "dark" ? (
        <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : resolved === "light" ? (
        <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <span className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
