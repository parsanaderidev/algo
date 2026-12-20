"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Search, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  ALGORITHM_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type AlgorithmTemplate,
  type TemplateCategory,
} from "@/lib/templates";

interface TemplatePickerProps {
  onSelect: (template: AlgorithmTemplate) => void;
}

export function TemplatePicker({ onSelect }: TemplatePickerProps) {
  const { locale } = useLanguage();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<TemplateCategory | "all">("all");
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALGORITHM_TEMPLATES.filter((tpl) => {
      if (category !== "all" && tpl.category !== category) return false;
      if (!q) return true;
      return (
        tpl.title[locale].toLowerCase().includes(q) ||
        tpl.description[locale].toLowerCase().includes(q) ||
        tpl.title.en.toLowerCase().includes(q)
      );
    });
  }, [category, locale, query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
      >
        <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        <span>{locale === "fa" ? "قالب‌ها" : "Templates"}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={locale === "fa" ? "کتابخانهٔ قالب‌های الگوریتم" : "Algorithm templates"}
          className="absolute end-0 top-full z-50 mt-2 w-[min(26rem,92vw)] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[0_12px_32px_rgba(0,0,0,0.14)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3 py-2.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              {locale === "fa" ? "قالب‌های آماده" : "Algorithm templates"}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={locale === "fa" ? "بستن" : "Close"}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2 border-b border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                type="search"
                dir="auto"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === "fa" ? "جست‌وجوی قالب…" : "Search templates…"
                }
                className="h-8 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] pe-3 ps-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                  category === "all"
                    ? "border-[var(--accent)] bg-[var(--accent-subtle)] font-medium text-[var(--accent)]"
                    : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                }`}
              >
                {locale === "fa" ? "همه" : "All"}
              </button>
              {TEMPLATE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                    category === cat.id
                      ? "border-[var(--accent)] bg-[var(--accent-subtle)] font-medium text-[var(--accent)]"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                  }`}
                >
                  {cat.label[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                {locale === "fa" ? "قالبی یافت نشد." : "No matching templates."}
              </p>
            ) : (
              <div className="space-y-0.5">
                {filtered.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onSelect(tpl);
                      setOpen(false);
                    }}
                    className="flex w-full flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-start transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
                  >
                    <span className="text-xs font-medium text-[var(--text-primary)]">
                      {tpl.title[locale]}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {tpl.description[locale]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
