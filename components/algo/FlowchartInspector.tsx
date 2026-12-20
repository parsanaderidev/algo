"use client";

import { useMemo } from "react";
import { Link2, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { localizeEdgeLabel } from "@/lib/i18n";
import {
  FLOW_NODE_TYPES,
  type FlowEdge,
  type FlowNode,
  type FlowNodeType,
} from "@/types/algo";

interface FlowchartInspectorProps {
  selectedNode: FlowNode | null;
  selectedEdge: FlowEdge | null;
  connectingFromId: string | null;
  onUpdateNode: (id: string, patch: Partial<FlowNode>) => void;
  onDeleteNode: (id: string) => void;
  onStartConnect: (id: string) => void;
  onUpdateEdgeLabel: (id: string, label: string) => void;
  onDeleteEdge: (id: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function FlowchartInspector({
  selectedNode,
  selectedEdge,
  connectingFromId,
  onUpdateNode,
  onDeleteNode,
  onStartConnect,
  onUpdateEdgeLabel,
  onDeleteEdge,
  inputRef,
}: FlowchartInspectorProps) {
  const { locale, t } = useLanguage();

  const nodeTypeOptions = useMemo<CustomSelectOption<FlowNodeType>[]>(
    () =>
      FLOW_NODE_TYPES.map((meta) => ({
        value: meta.value,
        label: t.flowNodeTypes[meta.value].label,
        description: t.flowNodeTypes[meta.value].shapeName,
      })),
    [t.flowNodeTypes],
  );

  if (!selectedNode && !selectedEdge) {
    return (
      <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
        <span>{t.inspectorIdle}</span>
      </div>
    );
  }

  if (selectedEdge) {
    const displayedLabel = localizeEdgeLabel(selectedEdge.label, locale);
    const presets = [
      { value: "", label: t.arrowLabelNone },
      { value: "Yes", label: t.arrowLabelYes },
      { value: "No", label: t.arrowLabelNo },
    ];

    return (
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {t.arrowLabelHeading}
          </span>
          <div className="flex items-center gap-1">
            {presets.map((preset) => {
              const normalizedCurrent =
                selectedEdge.label === "بله"
                  ? "Yes"
                  : selectedEdge.label === "خیر"
                    ? "No"
                    : selectedEdge.label ?? "";
              const active = normalizedCurrent === preset.value;
              return (
                <button
                  key={preset.value || "none"}
                  type="button"
                  onClick={() => onUpdateEdgeLabel(selectedEdge.id, preset.value)}
                  className={`h-7 rounded-md border px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-subtle)] font-medium text-[var(--accent)]"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            dir="auto"
            value={displayedLabel}
            onChange={(e) => onUpdateEdgeLabel(selectedEdge.id, e.target.value)}
            placeholder={t.arrowLabelPlaceholder}
            aria-label={t.arrowLabelAria}
            className="h-7 w-28 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          />
        </div>

        <button
          type="button"
          onClick={() => onDeleteEdge(selectedEdge.id)}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{t.deleteArrow}</span>
        </button>
      </div>
    );
  }

  if (!selectedNode) return null;

  const isConnectingThis = connectingFromId === selectedNode.id;

  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <div className="w-[9.5rem]">
          <CustomSelect
            value={selectedNode.type}
            options={nodeTypeOptions}
            onChange={(nextType) =>
              onUpdateNode(selectedNode.id, { type: nextType })
            }
            ariaLabel={t.shapeTypeAria}
            triggerClassName="border-[var(--border-default)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)]"
          />
        </div>

        <label htmlFor="node-text-input" className="sr-only">
          {t.shapeTextAria}
        </label>
        <input
          ref={inputRef}
          id="node-text-input"
          type="text"
          dir="auto"
          value={selectedNode.text}
          onChange={(e) =>
            onUpdateNode(selectedNode.id, { text: e.target.value })
          }
          placeholder={t.shapeTextPlaceholder}
          spellCheck={false}
          className="h-7 min-w-[10rem] flex-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onStartConnect(selectedNode.id)}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
            isConnectingThis
              ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]"
              : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{isConnectingThis ? t.clickTarget : t.connect}</span>
        </button>

        <button
          type="button"
          onClick={() => onDeleteNode(selectedNode.id)}
          aria-label={t.deleteNodeAria}
          title={t.deleteNodeTitle}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
