"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  group?: string;
}

interface CustomSelectProps<T extends string = string> {
  value: T;
  options: CustomSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  triggerClassName?: string;
  menuClassName?: string;
  align?: "start" | "end";
  disabled?: boolean;
}

export function CustomSelect<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  triggerClassName = "",
  menuClassName = "",
  align = "start",
  disabled = false,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [openUpward, setOpenUpward] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const selectedIndex = useMemo(
    () => Math.max(0, options.findIndex((o) => o.value === value)),
    [options, value],
  );
  const selectedOption = options[selectedIndex] ?? options[0];

  // Group options preserving order
  const grouped = useMemo(() => {
    const groups: { label: string | null; items: { opt: CustomSelectOption<T>; flatIndex: number }[] }[] = [];
    const map = new Map<string | null, { opt: CustomSelectOption<T>; flatIndex: number }[]>();

    options.forEach((opt, flatIndex) => {
      const key = opt.group ?? null;
      if (!map.has(key)) {
        const list: { opt: CustomSelectOption<T>; flatIndex: number }[] = [];
        map.set(key, list);
        groups.push({ label: key, items: list });
      }
      map.get(key)!.push({ opt, flatIndex });
    });

    return groups;
  }, [options]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 240 && rect.top > 240);
      setHighlightedIndex(selectedIndex);
    }
    setOpen((prev) => !prev);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        toggleOpen();
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case "Home":
        event.preventDefault();
        setHighlightedIndex(0);
        break;
      case "End":
        event.preventDefault();
        setHighlightedIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (options[highlightedIndex]) {
          onChange(options[highlightedIndex].value);
        }
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex min-w-0">
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`inline-flex h-7 w-full min-w-0 items-center justify-between gap-1.5 rounded-md border px-2 text-start text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${triggerClassName}`}
      >
        <span className="truncate">{selectedOption?.label ?? ""}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute z-50 min-w-[11.5rem] max-w-[18rem] overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)] max-h-64 ${
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${align === "end" ? "end-0" : "start-0"} ${menuClassName}`}
        >
          {grouped.map((group, groupIndex) => (
            <div
              key={group.label ?? `group-${groupIndex}`}
              className={
                groupIndex > 0
                  ? "mt-1 border-t border-[var(--border-default)] pt-1"
                  : ""
              }
            >
              {group.label ? (
                <div className="px-2 py-1 text-[10px] font-medium text-[var(--text-muted)]">
                  {group.label}
                </div>
              ) : null}
              {group.items.map(({ opt, flatIndex }) => {
                const isSelected = opt.value === value;
                const isHighlighted = flatIndex === highlightedIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(flatIndex)}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-start text-xs transition-colors ${
                      isSelected
                        ? "bg-[var(--accent-subtle)] font-medium text-[var(--accent)]"
                        : isHighlighted
                          ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">{opt.label}</span>
                      {opt.description ? (
                        <span className="truncate text-[10px] font-normal text-[var(--text-muted)]">
                          {opt.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
