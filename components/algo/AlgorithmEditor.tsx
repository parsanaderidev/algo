"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  GitBranch,
  Plus,
  Redo2,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { createId } from "@/lib/examples";
import { formatBoundaryText, formatNumber, type Dictionary, type Locale } from "@/lib/i18n";
import { STEP_TYPES, type AlgorithmStep, type StepType } from "@/types/algo";

interface AlgorithmEditorProps {
  steps: AlgorithmStep[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onChange: (steps: AlgorithmStep[]) => void;
  onGenerateFlowchart: () => void;
}

function getTypeAccentClass(type: StepType): string {
  switch (type) {
    case "start":
    case "end":
      return "border-[var(--border-hover)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium";
    case "condition":
    case "loop":
      return "border-[var(--accent)]/40 bg-[var(--accent-subtle)] text-[var(--accent)]";
    case "input":
    case "output":
      return "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]";
    case "process":
    default:
      return "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]";
  }
}

interface StepRowProps {
  step: AlgorithmStep;
  index: number;
  total: number;
  isIndented: boolean;
  locale: Locale;
  t: Dictionary;
  typeOptions: CustomSelectOption<StepType>[];
  registerInputRef: (id: string, el: HTMLInputElement | null) => void;
  onTypeChange: (id: string, type: StepType) => void;
  onTextChange: (id: string, text: string) => void;
  onInsertBelow: (index: number) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onDelete: (id: string, index: number) => void;
}

const AlgorithmStepRow = memo(function AlgorithmStepRow({
  step,
  index,
  total,
  isIndented,
  locale,
  t,
  typeOptions,
  registerInputRef,
  onTypeChange,
  onTextChange,
  onInsertBelow,
  onMove,
  onDelete,
}: StepRowProps) {
  const meta = t.stepTypes[step.type];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onInsertBelow(index);
    } else if (e.altKey && e.key === "ArrowUp") {
      e.preventDefault();
      onMove(index, -1);
    } else if (e.altKey && e.key === "ArrowDown") {
      e.preventDefault();
      onMove(index, 1);
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Backspace" && !step.text) {
      e.preventDefault();
      onDelete(step.id, index);
    }
  };

  return (
    <li className="group flex flex-col gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2 transition-colors hover:border-[var(--border-hover)] sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 sm:shrink-0">
        <span
          aria-hidden="true"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs text-[var(--text-muted)]"
        >
          {formatNumber(index + 1, locale)}.
        </span>

        <div className="w-[6.75rem]">
          <CustomSelect
            value={step.type}
            options={typeOptions}
            onChange={(nextType) => onTypeChange(step.id, nextType)}
            ariaLabel={t.stepTypeAria(index + 1)}
            triggerClassName={getTypeAccentClass(step.type)}
          />
        </div>
      </div>

      <div
        className={`flex min-w-0 flex-1 items-center gap-1.5 ${
          isIndented ? "sm:ps-3" : ""
        }`}
      >
        <label htmlFor={`step-text-${step.id}`} className="sr-only">
          {t.stepTextAria(index + 1)}
        </label>
        <input
          ref={(el) => registerInputRef(step.id, el)}
          id={`step-text-${step.id}`}
          type="text"
          dir={locale === "fa" ? "rtl" : "auto"}
          value={formatBoundaryText(step.type, step.text, locale)}
          onChange={(e) => onTextChange(step.id, e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={meta.placeholder}
          spellCheck={false}
          className={`h-8 min-w-0 flex-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] sm:text-[13px] ${
            locale === "en" ? "font-mono" : ""
          }`}
        />

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onInsertBelow(index)}
            aria-label={t.insertBelowAria(index + 1)}
            title={t.insertBelowTitle}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            aria-label={t.moveUpAria(index + 1)}
            title={t.moveUpTitle}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1}
            aria-label={t.moveDownAria(index + 1)}
            title={t.moveDownTitle}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(step.id, index)}
            aria-label={t.deleteStepAria(index + 1)}
            title={t.deleteStepTitle}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
});

export function AlgorithmEditor({
  steps,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onChange,
  onGenerateFlowchart,
}: AlgorithmEditorProps) {
  const { locale, t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const pendingFocusId = useRef<string | null>(null);

  const typeOptions = useMemo<CustomSelectOption<StepType>[]>(
    () => [
      { value: "start", label: t.stepTypes.start.label },
      { value: "input", label: t.stepTypes.input.label },
      { value: "output", label: t.stepTypes.output.label },
      { value: "process", label: t.stepTypes.process.label },
      { value: "condition", label: t.stepTypes.condition.label },
      { value: "loop", label: t.stepTypes.loop.label },
      { value: "end", label: t.stepTypes.end.label },
    ],
    [t],
  );

  const registerInputRef = useCallback((id: string, el: HTMLInputElement | null) => {
    if (el) {
      inputRefs.current.set(id, el);
    } else {
      inputRefs.current.delete(id);
    }
  }, []);

  useEffect(() => {
    if (!pendingFocusId.current) return;
    const target = inputRefs.current.get(pendingFocusId.current);
    if (target) {
      target.focus();
      pendingFocusId.current = null;
    }
  }, [steps]);

  const handleStepTextChange = useCallback(
    (id: string, text: string) => {
      onChange(steps.map((step) => (step.id === id ? { ...step, text } : step)));
    },
    [onChange, steps],
  );

  const handleStepTypeChange = useCallback(
    (id: string, type: StepType) => {
      onChange(
        steps.map((step) => {
          if (step.id !== id) return step;
          const previousDefault = t.stepTypes[step.type].label;
          const shouldFillDefault =
            step.text.trim().length === 0 || step.text === previousDefault;
          return {
            ...step,
            type,
            text:
              shouldFillDefault && (type === "start" || type === "end")
                ? t.stepTypes[type].label
                : step.text,
          };
        }),
      );
    },
    [onChange, steps, t.stepTypes],
  );

  const handleAddStep = useCallback(
    (type: StepType = "process", afterIndex?: number) => {
      const newStep: AlgorithmStep = {
        id: createId("step"),
        type,
        text:
          type === "start" || type === "end" ? t.stepTypes[type].label : "",
      };
      pendingFocusId.current = newStep.id;

      if (afterIndex === undefined) {
        const endIdx = steps.findIndex(
          (s, idx) => s.type === "end" && idx === steps.length - 1,
        );
        if (endIdx >= 0 && type !== "end") {
          const next = [...steps];
          next.splice(endIdx, 0, newStep);
          onChange(next);
          return;
        }
        onChange([...steps, newStep]);
        return;
      }

      const next = [...steps];
      next.splice(afterIndex + 1, 0, newStep);
      onChange(next);
    },
    [onChange, steps, t.stepTypes],
  );

  const handleInsertBelow = useCallback(
    (index: number) => handleAddStep("process", index),
    [handleAddStep],
  );

  const handleMove = useCallback(
    (index: number, direction: -1 | 1) => {
      const target = index + direction;
      if (target < 0 || target >= steps.length) return;
      const next = [...steps];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      onChange(next);
    },
    [onChange, steps],
  );

  const handleDelete = useCallback(
    (id: string, index: number) => {
      const prevStep = steps[index - 1] ?? steps[index + 1];
      if (prevStep) {
        pendingFocusId.current = prevStep.id;
      }
      onChange(steps.filter((step) => step.id !== id));
    },
    [onChange, steps],
  );

  const handleCopyText = async () => {
    const lines = steps.map(
      (step, index) =>
        `${formatNumber(index + 1, locale)}. ${formatBoundaryText(step.type, step.text.trim(), locale) || t.stepTypes[step.type].label}`,
    );
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const normalizedQuery = filterQuery.trim().toLowerCase();
  const visibleEntries = useMemo(() => {
    return steps
      .map((step, index) => ({ step, index }))
      .filter(({ step }) => {
        if (!normalizedQuery) return true;
        return (
          step.text.toLowerCase().includes(normalizedQuery) ||
          t.stepTypes[step.type].label.toLowerCase().includes(normalizedQuery)
        );
      });
  }, [steps, normalizedQuery, t.stepTypes]);

  return (
    <section
      aria-label={t.algorithmEditorAria}
      className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-muted)]">
            {t.stepCount(steps.length)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label={t.undo}
              title={`${t.undo} (Ctrl+Z)`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Undo2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label={t.redo}
              title={`${t.redo} (Ctrl+Shift+Z)`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Redo2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyText}
            disabled={steps.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {copied ? (
              <Check
                className="h-3.5 w-3.5 text-[var(--success)]"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{copied ? t.copied : t.copy}</span>
          </button>

          <button
            type="button"
            onClick={onGenerateFlowchart}
            disabled={steps.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--accent)] bg-[var(--accent-subtle)] px-2.5 text-xs font-medium text-[var(--accent)] transition-colors hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{t.buildFlowchart}</span>
          </button>
        </div>
      </div>

      {/* Filter bar appears automatically for longer algorithms */}
      {steps.length > 6 ? (
        <div className="relative mb-3">
          <Search
            className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            dir="auto"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder={t.filterStepsPlaceholder}
            aria-label={t.filterStepsPlaceholder}
            className="h-8 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] pe-8 ps-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] focus-visible:border-[var(--accent)] focus-visible:bg-[var(--bg-surface)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          />
          {filterQuery ? (
            <button
              type="button"
              onClick={() => setFilterQuery("")}
              aria-label={t.clearFilter}
              className="absolute end-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {steps.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">{t.emptyStepsTitle}</p>
          <button
            type="button"
            onClick={() => handleAddStep("start")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{t.addStartStep}</span>
          </button>
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
          {t.noMatchingSteps}
        </div>
      ) : (
        <ol className="max-h-[34rem] space-y-2 overflow-y-auto pe-0.5">
          {visibleEntries.map(({ step, index }) => {
            const isIndented =
              step.type === "output" ||
              (index > 0 &&
                (steps[index - 1].type === "condition" ||
                  steps[index - 1].type === "loop"));

            return (
              <AlgorithmStepRow
                key={step.id}
                step={step}
                index={index}
                total={steps.length}
                isIndented={isIndented}
                locale={locale}
                t={t}
                typeOptions={typeOptions}
                registerInputRef={registerInputRef}
                onTypeChange={handleStepTypeChange}
                onTextChange={handleStepTextChange}
                onInsertBelow={handleInsertBelow}
                onMove={handleMove}
                onDelete={handleDelete}
              />
            );
          })}
        </ol>
      )}

      {/* Quick add bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="me-1 text-xs text-[var(--text-muted)]">{t.addLabel}</span>
          {STEP_TYPES.map((typeMeta) => (
            <button
              key={typeMeta.value}
              type="button"
              onClick={() => handleAddStep(typeMeta.value)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Plus className="h-3 w-3 opacity-70" strokeWidth={1.75} aria-hidden="true" />
              <span>{t.stepTypes[typeMeta.value].label}</span>
            </button>
          ))}
        </div>
        <p className="hidden text-[11px] text-[var(--text-muted)] lg:block">
          {t.editorHint}
        </p>
      </div>
    </section>
  );
}
