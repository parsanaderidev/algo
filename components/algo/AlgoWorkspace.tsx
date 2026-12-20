"use client";

import { useState, useSyncExternalStore } from "react";
import { GitBranch, ListOrdered } from "lucide-react";
import {
  STARTER_ALGORITHMS,
  cloneStarterDocument,
  createEmptyDocument,
} from "@/lib/examples";
import {
  getWorkspaceServerSnapshot,
  getWorkspaceSnapshot,
  subscribeWorkspace,
  updateWorkspace,
} from "@/lib/storage";
import { generateFlowchartFromSteps } from "@/lib/sync";
import type {
  AlgorithmDocument,
  AlgorithmStep,
  FlowEdge,
  FlowNode,
} from "@/types/algo";
import { AlgorithmEditor } from "@/components/algo/AlgorithmEditor";
import { DocumentBar } from "@/components/algo/DocumentBar";
import { FlowchartCanvas } from "@/components/algo/FlowchartCanvas";

type Mode = "algorithm" | "flowchart";

export function AlgoWorkspace() {
  const { documents, activeId } = useSyncExternalStore(
    subscribeWorkspace,
    getWorkspaceSnapshot,
    getWorkspaceServerSnapshot,
  );
  const [mode, setMode] = useState<Mode>("algorithm");

  const activeDoc =
    documents.find((doc) => doc.id === activeId) ?? documents[0];

  if (!activeDoc) return null;

  const updateActiveDoc = (
    updater: (doc: AlgorithmDocument) => AlgorithmDocument,
  ) => {
    updateWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.id === activeDoc.id
          ? { ...updater(doc), updatedAt: Date.now() }
          : doc,
      ),
    }));
  };

  const handleStepsChange = (steps: AlgorithmStep[]) => {
    updateActiveDoc((doc) => ({ ...doc, steps }));
  };

  const handleFlowchartChange = (nodes: FlowNode[], edges: FlowEdge[]) => {
    updateActiveDoc((doc) => ({ ...doc, nodes, edges }));
  };

  const handleGenerateFlowchart = () => {
    const { nodes, edges } = generateFlowchartFromSteps(activeDoc.steps);
    updateActiveDoc((doc) => ({ ...doc, nodes, edges }));
    setMode("flowchart");
  };

  const handleSelectDocument = (id: string) => {
    updateWorkspace((prev) => ({ ...prev, activeId: id }));
  };

  const handleCreateDocument = () => {
    updateWorkspace((prev) => {
      const empty = createEmptyDocument(`Algorithm ${prev.documents.length + 1}`);
      return {
        documents: [empty, ...prev.documents],
        activeId: empty.id,
      };
    });
    setMode("algorithm");
  };

  const handleRenameDocument = (id: string, title: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.id === id ? { ...doc, title, updatedAt: Date.now() } : doc,
      ),
    }));
  };

  const handleDeleteDocument = (id: string) => {
    updateWorkspace((prev) => {
      if (prev.documents.length <= 1) return prev;
      const next = prev.documents.filter((doc) => doc.id !== id);
      return {
        documents: next,
        activeId: prev.activeId === id ? next[0].id : prev.activeId,
      };
    });
  };

  const handleLoadExample = (starterId: string) => {
    updateWorkspace((prev) => {
      const existing = prev.documents.find((doc) => doc.id === starterId);
      if (existing) {
        return { ...prev, activeId: existing.id };
      }
      const cloned = cloneStarterDocument(starterId);
      return {
        documents: [cloned, ...prev.documents],
        activeId: cloned.id,
      };
    });
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      {/* Compact hero matching Radix */}
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Write algorithms and flowcharts.
        </h1>
        <p className="text-sm text-[var(--text-secondary)] sm:text-base">
          A minimal workspace for pseudocode steps and standard flowcharts.
        </p>
      </div>

      {/* Document bar + mode switch */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Editor mode"
            className="inline-flex w-fit items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "algorithm"}
              onClick={() => setMode("algorithm")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                mode === "algorithm"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[var(--border-default)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Algorithm</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "flowchart"}
              onClick={() => setMode("flowchart")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                mode === "flowchart"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[var(--border-default)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Flowchart</span>
            </button>
          </div>

          <div className="min-w-0 flex-1 sm:max-w-md">
            <DocumentBar
              documents={documents}
              activeDoc={activeDoc}
              onSelect={handleSelectDocument}
              onCreate={handleCreateDocument}
              onRename={handleRenameDocument}
              onDelete={handleDeleteDocument}
            />
          </div>
        </div>

        {/* Active editor */}
        {mode === "algorithm" ? (
          <AlgorithmEditor
            steps={activeDoc.steps}
            onChange={handleStepsChange}
            onGenerateFlowchart={handleGenerateFlowchart}
          />
        ) : (
          <FlowchartCanvas
            title={activeDoc.title}
            nodes={activeDoc.nodes}
            edges={activeDoc.edges}
            onChange={handleFlowchartChange}
          />
        )}
      </div>

      {/* Starter examples matching Radix */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-xs text-[var(--text-muted)]">Examples:</span>
        {STARTER_ALGORITHMS.map((starter) => {
          const isActive =
            activeDoc.id === starter.id || activeDoc.title === starter.title;
          return (
            <button
              key={starter.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleLoadExample(starter.id)}
              className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isActive
                  ? "border-[var(--accent)] bg-[var(--accent-subtle)] font-medium text-[var(--accent)]"
                  : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {starter.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
