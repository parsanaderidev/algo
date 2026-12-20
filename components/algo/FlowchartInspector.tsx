"use client";

import { Link2, Trash2 } from "lucide-react";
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
  if (!selectedNode && !selectedEdge) {
    return (
      <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
        <span>
          Select a shape to edit, drag to move, or use a port to connect arrows.
        </span>
      </div>
    );
  }

  if (selectedEdge) {
    return (
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Arrow label:
          </span>
          <div className="flex items-center gap-1">
            {["", "Yes", "No"].map((preset) => {
              const active = (selectedEdge.label ?? "") === preset;
              return (
                <button
                  key={preset || "none"}
                  type="button"
                  onClick={() => onUpdateEdgeLabel(selectedEdge.id, preset)}
                  className={`h-7 rounded-md border px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-subtle)] font-medium text-[var(--accent)]"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                  }`}
                >
                  {preset || "None"}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={selectedEdge.label ?? ""}
            onChange={(e) => onUpdateEdgeLabel(selectedEdge.id, e.target.value)}
            placeholder="Custom label"
            aria-label="Arrow label"
            className="h-7 w-28 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          />
        </div>

        <button
          type="button"
          onClick={() => onDeleteEdge(selectedEdge.id)}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Delete arrow</span>
        </button>
      </div>
    );
  }

  if (!selectedNode) return null;

  const isConnectingThis = connectingFromId === selectedNode.id;

  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <label htmlFor="node-type-select" className="sr-only">
          Shape type
        </label>
        <select
          id="node-type-select"
          value={selectedNode.type}
          onChange={(e) =>
            onUpdateNode(selectedNode.id, {
              type: e.target.value as FlowNodeType,
            })
          }
          className="h-7 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          {FLOW_NODE_TYPES.map((typeMeta) => (
            <option key={typeMeta.value} value={typeMeta.value}>
              {typeMeta.label} ({typeMeta.shapeName})
            </option>
          ))}
        </select>

        <label htmlFor="node-text-input" className="sr-only">
          Shape text
        </label>
        <input
          ref={inputRef}
          id="node-text-input"
          type="text"
          value={selectedNode.text}
          onChange={(e) =>
            onUpdateNode(selectedNode.id, { text: e.target.value })
          }
          placeholder="Node text..."
          spellCheck={false}
          className="h-7 min-w-[10rem] flex-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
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
          <span>{isConnectingThis ? "Click target…" : "Connect"}</span>
        </button>

        <button
          type="button"
          onClick={() => onDeleteNode(selectedNode.id)}
          aria-label="Delete selected node"
          title="Delete node"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
