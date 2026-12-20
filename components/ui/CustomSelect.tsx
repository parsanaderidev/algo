"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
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

interface MenuCoords {
  top: number;
  left?: number;
  right?: number;
  minWidth: number;
  maxHeight: number;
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
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedIndex = useMemo(
    () => Math.max(0, options.findIndex((o) => o.value === value)),
    [options, value],
  );
  const selectedOption = options[selectedIndex] ?? options[0];

  // Group options preserving order
  const grouped = useMemo(() => {
    const groups: {
      label: string | null;
      items: { opt: CustomSelectOption<T>; flatIndex: number }[];
    }[] = [];
    const map = new Map<
      string | null,
      { opt: CustomSelectOption<T>; flatIndex: number }[]
    >();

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

  const computeCoords = useCallback((): MenuCoords | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const isRtl = document.documentElement.dir === "rtl";
    const gap = 6;
    const viewportPad = 12;
    const preferredMaxH = 264;
    const spaceBelow = window.innerHeight - rect.bottom - gap - viewportPad;
    const spaceAbove = rect.top - gap - viewportPad;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(preferredMaxH, openUpward ? spaceAbove : spaceBelow),
    );
    const estHeight = Math.min(maxHeight, options.length * 34 + 16);
    const top = openUpward
      ? Math.max(viewportPad, rect.top - estHeight - gap)
      : Math.min(window.innerHeight - estHeight - viewportPad, rect.bottom + gap);

    const minWidth = Math.max(rect.width, 176);
    const alignRight = (isRtl && align === "start") || (!isRtl && align === "end");

    if (alignRight) {
      const right = Math.max(
        viewportPad,
        window.innerWidth - rect.right,
      );
      return { top, right, minWidth, maxHeight };
    }

    const left = Math.max(
      viewportPad,
      Math.min(rect.left, window.innerWidth - minWidth - viewportPad),
    );
    return { top, left, minWidth, maxHeight };
  }, [align, options.length]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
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

    const handleReposition = () => {
      setCoords(computeCoords());
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, computeCoords]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!open) {
      setHighlightedIndex(selectedIndex);
      setCoords(computeCoords());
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

  const menuPortal =
    open && coords && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              right: coords.right,
              minWidth: coords.minWidth,
              maxWidth: "min(20rem, calc(100vw - 24px))",
              maxHeight: coords.maxHeight,
              zIndex: 1000,
            }}
            className={`overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 shadow-[0_10px_30px_rgba(0,0,0,0.16)] ${menuClassName}`}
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
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={containerRef} className="relative flex w-full min-w-0">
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
      {menuPortal}
    </div>
  );
}
