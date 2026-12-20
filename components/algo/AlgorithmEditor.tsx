"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  GitBranch,
  Plus,
  Trash2,
} from "lucide-react";
import { createId } from "@/lib/examples";
import {
  STEP_TYPES,
  STEP_TYPE_MAP,
  type AlgorithmStep,
  type StepType,
} from "@/types/algo";

interface AlgorithmEditorProps {
  steps: AlgorithmStep[];
  onChange: (steps: AlgorithmStep[]) => void;
  onGenerateFlowchart: () => void;
}

function getTypeAccentClass(type: StepType): string {
  switch (type) {
    case "start":
    case "end":
      return "border-[var(--border-hover)] text-[var(--text-primary)] font-medium";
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

export function AlgorithmEditor({
  steps,
  onChange,
  onGenerateFlowchart,
}: AlgorithmEditorProps) {
  const [copied, setCopied] = useState(false);

  const handleStepTextChange = (id: string, text: string) => {
    onChange(steps.map((step) => (step.id === id ? { ...step, text } : step)));
  };

  const handleStepTypeChange = (id: string, type: StepType) => {
    onChange(
      steps.map((step) => {
        if (step.id !== id) return step;
        const previousPlaceholder = STEP_TYPE_MAP[step.type].placeholder;
        const shouldFillDefault =
          step.text.trim().length === 0 || step.text === previousPlaceholder;
        return {
          ...step,
          type,
          text:
            shouldFillDefault && (type === "start" || type === "end")
              ? STEP_TYPE_MAP[type].label
              : step.text,
        };
      }),
    );
  };

  const handleAddStep = (type: StepType = "process", afterIndex?: number) => {
    const newStep: AlgorithmStep = {
      id: createId("step"),
      type,
      text: type === "start" || type === "end" ? STEP_TYPE_MAP[type].label : "",
    };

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
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const handleDelete = (id: string) => {
    onChange(steps.filter((step) => step.id !== id));
  };

  const handleCopyText = async () => {
    const lines = steps.map(
      (step, index) => `${index + 1}. ${step.text.trim() || STEP_TYPE_MAP[step.type].label}`,
    );
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="Text-based algorithm editor"
      className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-[var(--text-muted)]">
          <span className="font-mono">{steps.length}</span>{" "}
          {steps.length === 1 ? "step" : "steps"}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyText}
            disabled={steps.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>

          <button
            type="button"
            onClick={onGenerateFlowchart}
            disabled={steps.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--accent)] bg-[var(--accent-subtle)] px-2.5 text-xs font-medium text-[var(--accent)] transition-colors hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Build flowchart</span>
          </button>
        </div>
      </div>

      {steps.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            No steps yet. Start building your algorithm below.
          </p>
          <button
            type="button"
            onClick={() => handleAddStep("start")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Add Start step</span>
          </button>
        </div>
      ) : (
        <ol className="space-y-2">
          {steps.map((step, index) => {
            const meta = STEP_TYPE_MAP[step.type];
            const isIndented =
              step.type === "output" ||
              (index > 0 &&
                (steps[index - 1].type === "condition" ||
                  steps[index - 1].type === "loop"));

            return (
              <li
                key={step.id}
                className="group flex flex-col gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2 transition-colors hover:border-[var(--border-hover)] sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2 sm:shrink-0">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs text-[var(--text-muted)]"
                  >
                    {index + 1}.
                  </span>

                  <label htmlFor={`step-type-${step.id}`} className="sr-only">
                    Step {index + 1} type
                  </label>
                  <select
                    id={`step-type-${step.id}`}
                    value={step.type}
                    onChange={(e) =>
                      handleStepTypeChange(step.id, e.target.value as StepType)
                    }
                    className={`h-7 w-[6.5rem] rounded-md border px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${getTypeAccentClass(
                      step.type,
                    )}`}
                  >
                    {STEP_TYPES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className={`flex min-w-0 flex-1 items-center gap-1.5 ${
                    isIndented ? "sm:ps-3" : ""
                  }`}
                >
                  <label htmlFor={`step-text-${step.id}`} className="sr-only">
                    Step {index + 1} instruction
                  </label>
                  <input
                    id={`step-text-${step.id}`}
                    type="text"
                    value={step.text}
                    onChange={(e) =>
                      handleStepTextChange(step.id, e.target.value)
                    }
                    placeholder={meta.placeholder}
                    spellCheck={false}
                    className="h-8 min-w-0 flex-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] sm:text-[13px]"
                  />

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleAddStep("process", index)}
                      aria-label={`Insert step after step ${index + 1}`}
                      title="Insert step below"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move step ${index + 1} up`}
                      title="Move up"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
                    >
                      <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === steps.length - 1}
                      aria-label={`Move step ${index + 1} down`}
                      title="Move down"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(step.id)}
                      aria-label={`Delete step ${index + 1}`}
                      title="Delete step"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Quick add bar */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-default)] pt-3">
        <span className="me-1 text-xs text-[var(--text-muted)]">Add:</span>
        {STEP_TYPES.map((typeMeta) => (
          <button
            key={typeMeta.value}
            type="button"
            onClick={() => handleAddStep(typeMeta.value)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Plus className="h-3 w-3 opacity-70" strokeWidth={1.75} aria-hidden="true" />
            <span>{typeMeta.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
