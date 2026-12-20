"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { GitBranch, ListOrdered } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { AlgorithmEditor } from "@/components/algo/AlgorithmEditor";
import { DocumentBar } from "@/components/algo/DocumentBar";
import { FlowchartCanvas } from "@/components/algo/FlowchartCanvas";
import { TemplatePicker } from "@/components/algo/TemplatePicker";
import {
  STARTER_ALGORITHMS,
  cloneStarterDocument,
  createEmptyDocument,
} from "@/lib/examples";
import {
  instantiateTemplate,
  type AlgorithmTemplate,
} from "@/lib/templates";
import {
  canRedo as canRedoStack,
  canUndo as canUndoStack,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryStack,
} from "@/lib/history";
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

type Mode = "algorithm" | "flowchart";

export function AlgoWorkspace() {
  const { locale, t } = useLanguage();
  const { documents, activeId } = useSyncExternalStore(
    subscribeWorkspace,
    getWorkspaceSnapshot,
    getWorkspaceServerSnapshot,
  );
  const [mode, setMode] = useState<Mode>("algorithm");
  const [historyByDoc, setHistoryByDoc] = useState<
    Record<string, HistoryStack<Pick<AlgorithmDocument, "steps" | "nodes" | "edges">>>
  >({});

  const activeDoc =
    documents.find((doc) => doc.id === activeId) ?? documents[0];

  const getDocHistory = useCallback(
    (doc: AlgorithmDocument) =>
      historyByDoc[doc.id] ??
      createHistory({ steps: doc.steps, nodes: doc.nodes, edges: doc.edges }),
    [historyByDoc],
  );

  const commitDocContent = useCallback(
    (
      doc: AlgorithmDocument,
      nextContent: Pick<AlgorithmDocument, "steps" | "nodes" | "edges">,
    ) => {
      setHistoryByDoc((prev) => {
        const current =
          prev[doc.id] ??
          createHistory({ steps: doc.steps, nodes: doc.nodes, edges: doc.edges });
        return {
          ...prev,
          [doc.id]: pushHistory(current, nextContent),
        };
      });
      updateWorkspace((prev) => ({
        ...prev,
        documents: prev.documents.map((item) =>
          item.id === doc.id
            ? { ...item, ...nextContent, updatedAt: Date.now() }
            : item,
        ),
      }));
    },
    [],
  );

  const handleUndo = useCallback(() => {
    if (!activeDoc) return;
    const current = getDocHistory(activeDoc);
    if (!canUndoStack(current)) return;
    const undone = undoHistory(current);
    setHistoryByDoc((prev) => ({ ...prev, [activeDoc.id]: undone }));
    updateWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.map((item) =>
        item.id === activeDoc.id
          ? { ...item, ...undone.present, updatedAt: Date.now() }
          : item,
      ),
    }));
  }, [activeDoc, getDocHistory]);

  const handleRedo = useCallback(() => {
    if (!activeDoc) return;
    const current = getDocHistory(activeDoc);
    if (!canRedoStack(current)) return;
    const redone = redoHistory(current);
    setHistoryByDoc((prev) => ({ ...prev, [activeDoc.id]: redone }));
    updateWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.map((item) =>
        item.id === activeDoc.id
          ? { ...item, ...redone.present, updatedAt: Date.now() }
          : item,
      ),
    }));
  }, [activeDoc, getDocHistory]);

  // Global keyboard shortcuts for Undo / Redo (when not typing inside native inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;

      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.key.toLowerCase() === "z" && e.shiftKey) ||
        e.key.toLowerCase() === "y"
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRedo, handleUndo]);

  if (!activeDoc) return null;

  const activeHistory = getDocHistory(activeDoc);
  const canUndo = canUndoStack(activeHistory);
  const canRedo = canRedoStack(activeHistory);

  const handleStepsChange = (steps: AlgorithmStep[]) => {
    commitDocContent(activeDoc, {
      steps,
      nodes: activeDoc.nodes,
      edges: activeDoc.edges,
    });
  };

  const handleFlowchartChange = (nodes: FlowNode[], edges: FlowEdge[]) => {
    commitDocContent(activeDoc, {
      steps: activeDoc.steps,
      nodes,
      edges,
    });
  };

  const handleGenerateFlowchart = () => {
    const { nodes, edges } = generateFlowchartFromSteps(activeDoc.steps);
    commitDocContent(activeDoc, {
      steps: activeDoc.steps,
      nodes,
      edges,
    });
    setMode("flowchart");
  };

  const handleSelectDocument = (id: string) => {
    updateWorkspace((prev) => ({ ...prev, activeId: id }));
  };

  const handleCreateDocument = () => {
    updateWorkspace((prev) => {
      const empty = createEmptyDocument(
        t.defaultUntitled(prev.documents.length + 1),
      );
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

  const handleInsertTemplate = (template: AlgorithmTemplate) => {
    const doc = instantiateTemplate(template, locale);
    updateWorkspace((prev) => ({
      documents: [doc, ...prev.documents],
      activeId: doc.id,
    }));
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
          {t.headline}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] sm:text-base">
          {t.subtitle}
        </p>
      </div>

      {/* Document bar + mode switch */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label={t.editorModeAria}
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
              <span>{t.modeAlgorithm}</span>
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
              <span>{t.modeFlowchart}</span>
            </button>
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-lg sm:justify-end">
            <TemplatePicker onSelect={handleInsertTemplate} />
            <div className="min-w-0 flex-1 sm:max-w-sm">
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
        </div>

        {/* Active editor */}
        {mode === "algorithm" ? (
          <AlgorithmEditor
            steps={activeDoc.steps}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onChange={handleStepsChange}
            onGenerateFlowchart={handleGenerateFlowchart}
          />
        ) : (
          <FlowchartCanvas
            title={t.exampleTitles[activeDoc.id] ?? activeDoc.title}
            description={activeDoc.description}
            nodes={activeDoc.nodes}
            edges={activeDoc.edges}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onChange={handleFlowchartChange}
          />
        )}
      </div>

      {/* Starter examples matching Radix */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-xs text-[var(--text-muted)]">
          {t.examplesLabel}
        </span>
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
              {t.exampleTitles[starter.id] ?? starter.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
