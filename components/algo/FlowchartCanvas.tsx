"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Plus,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FlowchartInspector } from "@/components/algo/FlowchartInspector";
import { FlowchartNode } from "@/components/algo/FlowchartNode";
import { createId } from "@/lib/examples";
import {
  downloadFlowchartPng,
  downloadFlowchartSvg,
} from "@/lib/flowchart-export";
import {
  autoLayoutFlowchart,
  buildArrowheadPoints,
  buildEdgePath,
  buildPreviewPath,
  findSnapTarget,
  getFlowBounds,
  getPortPoint,
  type Side,
} from "@/lib/flowchart-layout";
import { formatNumber, localizeEdgeLabel } from "@/lib/i18n";
import {
  FLOW_NODE_TYPES,
  type FlowEdge,
  type FlowNode,
  type FlowNodeType,
} from "@/types/algo";

interface FlowchartCanvasProps {
  title: string;
  description?: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onChange: (nodes: FlowNode[], edges: FlowEdge[]) => void;
}

const GRID_SIZE = 10;
const ALIGN_THRESHOLD = 6;

function snap(value: number): number {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

function getIsDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
  if (meta === "dark") return true;
  if (meta === "light") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

export function FlowchartCanvas({
  title,
  description,
  nodes,
  edges,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onChange,
}: FlowchartCanvasProps) {
  const { locale, t } = useLanguage();
  const svgRef = useRef<SVGSVGElement>(null);
  const inspectorInputRef = useRef<HTMLInputElement>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);
  const [hoverTargetId, setHoverTargetId] = useState<string | null>(null);
  const [dragConnect, setDragConnect] = useState<{
    fromId: string;
    fromSide: Side;
    x: number;
    y: number;
    snapNodeId: string | null;
    snapSide: Side | null;
  } | null>(null);
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isExporting, setIsExporting] = useState(false);

  const dragState = useRef<
    | {
        mode: "node";
        nodeId: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
      }
    | {
        mode: "pan";
        startX: number;
        startY: number;
        origPanX: number;
        origPanY: number;
      }
    | {
        mode: "connect";
        fromId: string;
        fromSide: Side;
      }
    | null
  >(null);

  const nodeMap = useMemo(() => {
    const map = new Map<string, FlowNode>();
    for (const node of nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [nodes]);

  const selectedNode = selectedNodeId
    ? nodeMap.get(selectedNodeId) ?? null
    : null;
  const selectedEdge = selectedEdgeId
    ? edges.find((edge) => edge.id === selectedEdgeId) ?? null
    : null;

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      const scaleX = 720 / rect.width;
      const scaleY = 560 / rect.height;
      return {
        x: ((clientX - rect.left) * scaleX - pan.x) / zoom,
        y: ((clientY - rect.top) * scaleY - pan.y) / zoom,
      };
    },
    [pan.x, pan.y, zoom],
  );

  const commitEdge = useCallback(
    (fromId: string, toId: string, fromSide?: Side, toSide?: Side) => {
      if (fromId === toId) return;
      const exists = edges.some(
        (edge) => edge.from === fromId && edge.to === toId,
      );
      if (exists) return;

      const fromNode = nodeMap.get(fromId);
      let label: string | undefined;
      if (fromNode?.type === "condition") {
        const hasYes = edges.some(
          (e) =>
            e.from === fromId && (e.label === "Yes" || e.label === "بله"),
        );
        label = hasYes ? "No" : "Yes";
      }

      const newEdge: FlowEdge = {
        id: createId("edge"),
        from: fromId,
        to: toId,
        label,
        fromSide,
        toSide,
      };
      onChange(nodes, [...edges, newEdge]);
      setSelectedEdgeId(newEdge.id);
      setSelectedNodeId(null);
    },
    [edges, nodeMap, nodes, onChange],
  );

  const handleAddNode = (type: FlowNodeType) => {
    const baseNode = selectedNode ?? nodes[nodes.length - 1];
    const x = baseNode ? snap(baseNode.x + 20) : 360;
    const y = baseNode ? snap(baseNode.y + 98) : 120;
    const clampedX = Math.max(90, Math.min(630, x));
    const clampedY = Math.max(50, Math.min(1600, y));

    const newNode: FlowNode = {
      id: createId("node"),
      type,
      text: t.flowNodeTypes[type].defaultText,
      x: clampedX,
      y: clampedY,
    };

    const nextEdges =
      selectedNode && type !== "start"
        ? [
            ...edges,
            {
              id: createId("edge"),
              from: selectedNode.id,
              to: newNode.id,
              label:
                selectedNode.type === "condition"
                  ? edges.some(
                      (e) =>
                        e.from === selectedNode.id &&
                        (e.label === "Yes" || e.label === "بله"),
                    )
                    ? "No"
                    : "Yes"
                  : undefined,
            },
          ]
        : edges;

    onChange([...nodes, newNode], nextEdges);
    setSelectedNodeId(newNode.id);
    setSelectedEdgeId(null);
    setConnectingFromId(null);
  };

  const handleUpdateNode = useCallback(
    (id: string, patch: Partial<FlowNode>) => {
      onChange(
        nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
        edges,
      );
    },
    [edges, nodes, onChange],
  );

  const handleDeleteNode = useCallback(
    (id: string) => {
      onChange(
        nodes.filter((node) => node.id !== id),
        edges.filter((edge) => edge.from !== id && edge.to !== id),
      );
      if (selectedNodeId === id) setSelectedNodeId(null);
      if (connectingFromId === id) setConnectingFromId(null);
    },
    [connectingFromId, edges, nodes, onChange, selectedNodeId],
  );

  const handleStartConnect = useCallback(
    (nodeId: string) => {
      if (connectingFromId === nodeId) {
        setConnectingFromId(null);
        return;
      }
      setConnectingFromId(nodeId);
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
    },
    [connectingFromId],
  );

  // Start drag-to-connect from ANY of the 4 stable handles
  const handleHandlePointerDown = useCallback(
    (e: React.PointerEvent<SVGGElement>, node: FlowNode, side: Side) => {
      e.stopPropagation();
      const startPt = getPortPoint(node, side);
      dragState.current = {
        mode: "connect",
        fromId: node.id,
        fromSide: side,
      };
      setDragConnect({
        fromId: node.id,
        fromSide: side,
        x: startPt.x,
        y: startPt.y,
        snapNodeId: null,
        snapSide: null,
      });
      setConnectingFromId(node.id);
      setSelectedNodeId(node.id);
      setSelectedEdgeId(null);
      svgRef.current?.setPointerCapture?.(e.pointerId);
    },
    [],
  );

  const handleNodePointerEnter = useCallback((nodeId: string) => {
    setHoverTargetId(nodeId);
  }, []);

  const handleNodePointerLeave = useCallback((nodeId: string) => {
    setHoverTargetId((prev) => (prev === nodeId ? null : prev));
  }, []);

  const handleNodePointerDown = useCallback(
    (e: React.PointerEvent<SVGGElement>, node: FlowNode) => {
      e.stopPropagation();
      // If user clicked the Inspector "Connect" button earlier, clicking a target completes it
      if (connectingFromId && connectingFromId !== node.id && !dragConnect) {
        commitEdge(connectingFromId, node.id);
        setConnectingFromId(null);
        return;
      }

      const world = clientToWorld(e.clientX, e.clientY);
      dragState.current = {
        mode: "node",
        nodeId: node.id,
        startX: world.x,
        startY: world.y,
        origX: node.x,
        origY: node.y,
      };
      setSelectedNodeId(node.id);
      setSelectedEdgeId(null);
      svgRef.current?.setPointerCapture?.(e.pointerId);
    },
    [clientToWorld, commitEdge, connectingFromId, dragConnect],
  );

  const handleSelectNode = useCallback((id: string) => {
    setSelectedNodeId(id);
    setSelectedEdgeId(null);
  }, []);

  const handleDoubleClickNode = useCallback((id: string) => {
    setSelectedNodeId(id);
    setSelectedEdgeId(null);
    window.setTimeout(() => {
      inspectorInputRef.current?.focus();
      inspectorInputRef.current?.select();
    }, 0);
  }, []);

  const handleUpdateEdgeLabel = useCallback(
    (id: string, label: string) => {
      onChange(
        nodes,
        edges.map((edge) =>
          edge.id === id ? { ...edge, label: label || undefined } : edge,
        ),
      );
    },
    [edges, nodes, onChange],
  );

  const handleDeleteEdge = useCallback(
    (id: string) => {
      onChange(
        nodes,
        edges.filter((edge) => edge.id !== id),
      );
      if (selectedEdgeId === id) setSelectedEdgeId(null);
    },
    [edges, nodes, onChange, selectedEdgeId],
  );

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target !== svgRef.current) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setConnectingFromId(null);
    setDragConnect(null);
    dragState.current = {
      mode: "pan",
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const state = dragState.current;
    if (!state) return;

    if (state.mode === "connect") {
      const world = clientToWorld(e.clientX, e.clientY);
      const snapTarget = findSnapTarget(world, nodes, state.fromId, 38);
      setDragConnect({
        fromId: state.fromId,
        fromSide: state.fromSide,
        x: snapTarget ? snapTarget.point.x : world.x,
        y: snapTarget ? snapTarget.point.y : world.y,
        snapNodeId: snapTarget ? snapTarget.nodeId : null,
        snapSide: snapTarget ? snapTarget.side : null,
      });
      return;
    }

    if (state.mode === "node") {
      const world = clientToWorld(e.clientX, e.clientY);
      let nextX = snap(state.origX + (world.x - state.startX));
      let nextY = snap(state.origY + (world.y - state.startY));

      let guideX: number | null = null;
      let guideY: number | null = null;
      for (const other of nodes) {
        if (other.id === state.nodeId) continue;
        if (guideX === null && Math.abs(other.x - nextX) <= ALIGN_THRESHOLD) {
          nextX = other.x;
          guideX = other.x;
        }
        if (guideY === null && Math.abs(other.y - nextY) <= ALIGN_THRESHOLD) {
          nextY = other.y;
          guideY = other.y;
        }
      }
      setGuides({ x: guideX, y: guideY });

      onChange(
        nodes.map((node) =>
          node.id === state.nodeId ? { ...node, x: nextX, y: nextY } : node,
        ),
        edges,
      );
      return;
    }

    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = 720 / rect.width;
    const scaleY = 560 / rect.height;
    setPan({
      x: state.origPanX + (e.clientX - state.startX) * scaleX,
      y: state.origPanY + (e.clientY - state.startY) * scaleY,
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const state = dragState.current;
    if (state?.mode === "connect") {
      // Prefer the magnetically snapped handle; fall back to direct pointer release over a node
      const world = clientToWorld(e.clientX, e.clientY);
      const snapTarget = findSnapTarget(world, nodes, state.fromId, 38);
      if (snapTarget) {
        commitEdge(
          state.fromId,
          snapTarget.nodeId,
          state.fromSide,
          snapTarget.side,
        );
      } else {
        const elementUnder = document.elementFromPoint(e.clientX, e.clientY);
        const nodeEl = elementUnder?.closest("[data-node-id]");
        const targetNodeId = nodeEl?.getAttribute("data-node-id");
        if (targetNodeId && targetNodeId !== state.fromId) {
          commitEdge(state.fromId, targetNodeId, state.fromSide);
        }
      }
      setDragConnect(null);
      setConnectingFromId(null);
    }

    dragState.current = null;
    if (guides.x !== null || guides.y !== null) {
      setGuides({ x: null, y: null });
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.min(2, Math.max(0.4, Number((z + delta).toFixed(2)))));
  };

  const handleFitView = useCallback(
    (targetNodes: FlowNode[] = nodes) => {
      const bounds = getFlowBounds({ nodes: targetNodes });
      const pad = 64;
      const w = bounds.width + pad * 2;
      const h = bounds.height + pad * 2;
      const nextZoom = Math.min(1.15, Math.max(0.4, Math.min(720 / w, 560 / h)));
      const centerX = (bounds.minX + bounds.maxX) / 2;
      const centerY = (bounds.minY + bounds.maxY) / 2;
      setZoom(nextZoom);
      setPan({
        x: 360 - centerX * nextZoom,
        y: 280 - centerY * nextZoom,
      });
    },
    [nodes],
  );

  const handleAutoLayout = () => {
    const laidOut = autoLayoutFlowchart(nodes, edges);
    onChange(laidOut, edges);
    handleFitView(laidOut);
  };

  const handleExportSvg = () => {
    downloadFlowchartSvg({
      title,
      description,
      nodes,
      edges,
      locale,
      isDark: getIsDarkTheme(),
    });
  };

  const handleExportPng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await downloadFlowchartPng({
        title,
        description,
        nodes,
        edges,
        locale,
        isDark: getIsDarkTheme(),
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (e.key === "Delete" || e.key === "Backspace") {
      if (selectedNodeId) {
        e.preventDefault();
        handleDeleteNode(selectedNodeId);
      } else if (selectedEdgeId) {
        e.preventDefault();
        handleDeleteEdge(selectedEdgeId);
      }
      return;
    }

    if (e.key === "Escape") {
      setConnectingFromId(null);
      setDragConnect(null);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      return;
    }

    if (
      selectedNode &&
      (e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight")
    ) {
      e.preventDefault();
      const step = e.shiftKey ? 20 : 10;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      handleUpdateNode(selectedNode.id, {
        x: selectedNode.x + dx,
        y: selectedNode.y + dy,
      });
    }
  };

  const previewSource = dragConnect ? nodeMap.get(dragConnect.fromId) : null;
  const previewStart =
    previewSource && dragConnect
      ? getPortPoint(previewSource, dragConnect.fromSide)
      : null;

  return (
    <section
      aria-label={t.flowchartAria}
      onKeyDown={handleKeyDown}
      className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="me-0.5 text-xs text-[var(--text-muted)]">
            {t.addLabel}
          </span>
          {FLOW_NODE_TYPES.map((meta) => {
            const localMeta = t.flowNodeTypes[meta.value];
            return (
              <button
                key={meta.value}
                type="button"
                onClick={() => handleAddNode(meta.value)}
                title={t.addNodeTitle(localMeta.label, localMeta.shapeName)}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
              >
                <Plus className="h-3 w-3 opacity-70" strokeWidth={1.75} aria-hidden="true" />
                <span>{localMeta.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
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
            className="me-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Redo2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))
            }
            aria-label={t.zoomOut}
            title={t.zoomOut}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span className="w-11 text-center text-[11px] text-[var(--text-muted)] tabular-nums">
            {formatNumber(Math.round(zoom * 100), locale)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))
            }
            aria-label={t.zoomIn}
            title={t.zoomIn}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleFitView()}
            aria-label={t.fitView}
            title={t.fitView}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleAutoLayout}
            disabled={nodes.length === 0}
            aria-label={t.autoLayout}
            title={t.autoLayout}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            disabled={nodes.length === 0 || isExporting}
            aria-label="PNG"
            title={locale === "fa" ? "خروجی PNG با کیفیت بالا" : "Export PNG"}
            className="ms-1 inline-flex h-7 items-center gap-1 rounded-md border border-[var(--accent)] bg-[var(--accent-subtle)] px-2 text-xs font-medium text-[var(--accent)] transition-colors hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">PNG</span>
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            disabled={nodes.length === 0}
            aria-label={t.exportSvg}
            title={locale === "fa" ? "خروجی برداری SVG" : "Export SVG"}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">{t.exportSvg}</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div
        dir="ltr"
        className="flowchart-grid-bg relative overflow-hidden rounded-lg border border-[var(--border-default)]"
      >
        <svg
          ref={svgRef}
          viewBox="0 0 720 560"
          className="h-[460px] w-full touch-none select-none sm:h-[540px]"
          style={{ fontFamily: "inherit" }}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onWheel={handleWheel}
        >
          <defs>
            <marker
              id="algo-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--text-secondary)" />
            </marker>
            <marker
              id="algo-arrow-active"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent)" />
            </marker>
          </defs>

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Alignment guides while dragging */}
            {guides.x !== null ? (
              <line
                x1={guides.x}
                y1={-1000}
                x2={guides.x}
                y2={2000}
                stroke="var(--accent)"
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.5}
              />
            ) : null}
            {guides.y !== null ? (
              <line
                x1={-1000}
                y1={guides.y}
                x2={2000}
                y2={guides.y}
                stroke="var(--accent)"
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.5}
              />
            ) : null}

            {/* Connectors — rounded curves with labels centered directly ON the line */}
            {edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const displayLabel = localizeEdgeLabel(edge.label, locale);
              const { d, labelPoint } = buildEdgePath(
                fromNode,
                toNode,
                edge.fromSide,
                edge.toSide,
              );
              const isSelected = selectedEdgeId === edge.id;
              const pillW = Math.max(40, displayLabel.length * 8 + 18);

              return (
                <g
                  key={edge.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEdgeId(edge.id);
                    setSelectedNodeId(null);
                    setConnectingFromId(null);
                  }}
                  className="cursor-pointer"
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                  <path
                    d={d}
                    fill="none"
                    stroke={isSelected ? "var(--accent)" : "var(--text-secondary)"}
                    strokeWidth={isSelected ? 2.1 : 1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd={
                      isSelected ? "url(#algo-arrow-active)" : "url(#algo-arrow)"
                    }
                  />
                  {displayLabel ? (
                    <g>
                      <rect
                        x={labelPoint.x - pillW / 2}
                        y={labelPoint.y - 10.5}
                        width={pillW}
                        height={21}
                        rx={6}
                        fill="var(--bg-surface)"
                        stroke={
                          isSelected ? "var(--accent)" : "var(--border-hover)"
                        }
                        strokeWidth={1}
                      />
                      <text
                        x={labelPoint.x}
                        y={labelPoint.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={
                          isSelected ? "var(--accent)" : "var(--text-secondary)"
                        }
                        style={{
                          fontSize: "11px",
                          fontWeight: 500,
                          fontFamily: "inherit",
                        }}
                        className="pointer-events-none select-none"
                      >
                        {displayLabel}
                      </text>
                    </g>
                  ) : null}
                </g>
              );
            })}

            {/* Live rubber-band connector preview with explicit directional arrowhead */}
            {dragConnect && previewStart ? (() => {
              const tip = { x: dragConnect.x, y: dragConnect.y };
              const toSide = dragConnect.snapSide ?? undefined;
              const dist = Math.max(
                36,
                Math.min(130, Math.hypot(tip.x - previewStart.x, tip.y - previewStart.y) * 0.45),
              );
              const tangentOrigin = toSide
                ? {
                    x:
                      toSide === "left"
                        ? tip.x - dist
                        : toSide === "right"
                          ? tip.x + dist
                          : tip.x,
                    y:
                      toSide === "top"
                        ? tip.y - dist
                        : toSide === "bottom"
                          ? tip.y + dist
                          : tip.y,
                  }
                : previewStart;

              return (
                <g pointerEvents="none">
                  <path
                    d={buildPreviewPath(
                      previewStart,
                      tip,
                      dragConnect.fromSide,
                      toSide,
                    )}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                  <polygon
                    points={buildArrowheadPoints(tip, tangentOrigin, 10, 5)}
                    fill="var(--accent)"
                  />
                </g>
              );
            })() : null}

            {/* Nodes */}
            {nodes.map((node) => (
              <FlowchartNode
                key={node.id}
                node={node}
                ariaLabel={t.nodeAria(t.flowNodeTypes[node.type].label, node.text)}
                isSelected={selectedNodeId === node.id}
                isConnectSource={
                  connectingFromId === node.id || dragConnect?.fromId === node.id
                }
                isConnectTarget={
                  Boolean(dragConnect) &&
                  dragConnect?.fromId !== node.id &&
                  (dragConnect?.snapNodeId === node.id || hoverTargetId === node.id)
                }
                snappedPortSide={
                  dragConnect?.snapNodeId === node.id ? dragConnect.snapSide : null
                }
                isConnecting={Boolean(connectingFromId || dragConnect)}
                onPointerDown={handleNodePointerDown}
                onSelect={handleSelectNode}
                onHandlePointerDown={handleHandlePointerDown}
                onNodePointerEnter={handleNodePointerEnter}
                onNodePointerLeave={handleNodePointerLeave}
                onDoubleClick={handleDoubleClickNode}
              />
            ))}
          </g>
        </svg>

        {nodes.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
              {t.emptyCanvasHint}
            </p>
          </div>
        ) : null}
      </div>

      {/* Selected Node / Edge Inspector */}
      <FlowchartInspector
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        connectingFromId={connectingFromId}
        onUpdateNode={handleUpdateNode}
        onDeleteNode={handleDeleteNode}
        onStartConnect={handleStartConnect}
        onUpdateEdgeLabel={handleUpdateEdgeLabel}
        onDeleteEdge={handleDeleteEdge}
        inputRef={inspectorInputRef}
      />

      {/* Compact legend matching standard flowchart conventions */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
            <rect x="1" y="1" width="14" height="8" rx="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          {t.legendStartEnd}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
            <polygon points="3,1 15,1 13,9 1,9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          {t.legendIO}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
            <rect x="1" y="1" width="14" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          {t.legendProcess}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
            <polygon points="7,1 13,6 7,11 1,6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          {t.legendDecision}
        </span>
      </div>
    </section>
  );
}
