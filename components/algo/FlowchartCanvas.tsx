"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Download,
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
  autoLayoutFlowchart,
  buildEdgePath,
  getFlowBounds,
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

export function FlowchartCanvas({
  title,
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
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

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

  const clientToWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = 720 / rect.width;
    const scaleY = 560 / rect.height;
    return {
      x: ((clientX - rect.left) * scaleX - pan.x) / zoom,
      y: ((clientY - rect.top) * scaleY - pan.y) / zoom,
    };
  };

  const handleAddNode = (type: FlowNodeType) => {
    const baseNode = selectedNode ?? nodes[nodes.length - 1];
    const x = baseNode ? snap(baseNode.x + 20) : 360;
    const y = baseNode ? snap(baseNode.y + 95) : 120;
    const clampedX = Math.max(90, Math.min(630, x));
    const clampedY = Math.max(50, Math.min(1200, y));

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

  const handlePortClick = useCallback(
    (targetNodeId: string) => {
      if (!connectingFromId) {
        setConnectingFromId(targetNodeId);
        setSelectedNodeId(targetNodeId);
        setSelectedEdgeId(null);
        return;
      }

      if (connectingFromId === targetNodeId) {
        setConnectingFromId(null);
        return;
      }

      const exists = edges.some(
        (edge) => edge.from === connectingFromId && edge.to === targetNodeId,
      );
      if (!exists) {
        const fromNode = nodeMap.get(connectingFromId);
        let label: string | undefined;
        if (fromNode?.type === "condition") {
          const hasYes = edges.some(
            (e) =>
              e.from === connectingFromId &&
              (e.label === "Yes" || e.label === "بله"),
          );
          label = hasYes ? "No" : "Yes";
        }
        const newEdge: FlowEdge = {
          id: createId("edge"),
          from: connectingFromId,
          to: targetNodeId,
          label,
        };
        onChange(nodes, [...edges, newEdge]);
        setSelectedEdgeId(newEdge.id);
        setSelectedNodeId(null);
      }
      setConnectingFromId(null);
    },
    [connectingFromId, edges, nodeMap, nodes, onChange],
  );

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

  const handleNodePointerDown = useCallback(
    (e: React.PointerEvent<SVGGElement>, node: FlowNode) => {
      if (connectingFromId && connectingFromId !== node.id) {
        return;
      }
      e.stopPropagation();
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
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [connectingFromId, pan.x, pan.y, zoom],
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

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target !== svgRef.current) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setConnectingFromId(null);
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

    if (state.mode === "node") {
      const world = clientToWorld(e.clientX, e.clientY);
      let nextX = snap(state.origX + (world.x - state.startX));
      let nextY = snap(state.origY + (world.y - state.startY));

      // Compute alignment guides against other nodes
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

  const handleCanvasPointerUp = () => {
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
    const bounds = getFlowBounds({ nodes });
    const pad = 56;
    const vx = Math.floor(bounds.minX - pad);
    const vy = Math.floor(bounds.minY - pad);
    const vw = Math.ceil(bounds.width + pad * 2);
    const vh = Math.ceil(bounds.height + pad * 2);
    const exportFont =
      locale === "fa"
        ? "Peyda, Vazirmatn, sans-serif"
        : "ui-monospace, SFMono-Regular, monospace";

    const escapeXml = (str: string) =>
      str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const edgeMarkup = edges
      .map((edge) => {
        const from = nodeMap.get(edge.from);
        const to = nodeMap.get(edge.to);
        if (!from || !to) return "";
        const displayLabel = localizeEdgeLabel(edge.label, locale);
        const { d, labelPoint } = buildEdgePath(from, to, displayLabel);
        const pillW = Math.max(36, displayLabel.length * 8 + 16);
        const label = displayLabel
          ? `<rect x="${labelPoint.x - pillW / 2}" y="${labelPoint.y - 10}" width="${pillW}" height="20" rx="4" fill="#ffffff" stroke="#e5e5e5" /><text x="${labelPoint.x}" y="${labelPoint.y + 4}" text-anchor="middle" font-family="${exportFont}" font-size="11" fill="#525252">${escapeXml(displayLabel)}</text>`
          : "";
        return `<path d="${d}" fill="none" stroke="#525252" stroke-width="1.5" marker-end="url(#arrow)" />${label}`;
      })
      .join("");

    const nodeMarkup = nodes
      .map((node) => {
        const text = escapeXml(node.text);
        if (node.type === "start" || node.type === "end") {
          return `<rect x="${node.x - 66}" y="${node.y - 24}" width="132" height="48" rx="24" fill="#ffffff" stroke="#171717" stroke-width="1.5" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="${exportFont}" font-size="12" fill="#171717">${text}</text>`;
        }
        if (node.type === "io") {
          const pts = `${node.x - 66},${node.y - 26} ${node.x + 82},${node.y - 26} ${node.x + 66},${node.y + 26} ${node.x - 82},${node.y + 26}`;
          return `<polygon points="${pts}" fill="#ffffff" stroke="#171717" stroke-width="1.5" stroke-linejoin="round" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="${exportFont}" font-size="12" fill="#171717">${text}</text>`;
        }
        if (node.type === "condition") {
          const pts = `${node.x},${node.y - 42} ${node.x + 84},${node.y} ${node.x},${node.y + 42} ${node.x - 84},${node.y}`;
          return `<polygon points="${pts}" fill="#ffffff" stroke="#171717" stroke-width="1.5" stroke-linejoin="round" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="${exportFont}" font-size="12" fill="#171717">${text}</text>`;
        }
        return `<rect x="${node.x - 80}" y="${node.y - 26}" width="160" height="52" rx="6" fill="#ffffff" stroke="#171717" stroke-width="1.5" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="${exportFont}" font-size="12" fill="#171717">${text}</text>`;
      })
      .join("");

    const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}">
  <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#ffffff" />
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="#525252" />
    </marker>
  </defs>
  ${edgeMarkup}
  ${nodeMarkup}
</svg>`;

    const blob = new Blob([svgDoc], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "-") || "flowchart"}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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

  return (
    <section
      aria-label={t.flowchartAria}
      onKeyDown={handleKeyDown}
      className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5"
    >
      {/* Top toolbar: add shapes + view controls */}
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
          <span className="w-11 text-center font-mono text-[11px] text-[var(--text-muted)]">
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
            onClick={handleExportSvg}
            disabled={nodes.length === 0}
            aria-label={t.exportSvg}
            title={t.exportSvg}
            className="ms-1 inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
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
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
          onWheel={handleWheel}
        >
          <defs>
            <marker
              id="algo-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-secondary)" />
            </marker>
            <marker
              id="algo-arrow-active"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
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

            {/* Connectors */}
            {edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const displayLabel = localizeEdgeLabel(edge.label, locale);
              const { d, labelPoint } = buildEdgePath(
                fromNode,
                toNode,
                displayLabel,
              );
              const isSelected = selectedEdgeId === edge.id;
              const pillW = Math.max(38, displayLabel.length * 8 + 16);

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
                    strokeWidth={isSelected ? 2.2 : 1.5}
                    markerEnd={
                      isSelected ? "url(#algo-arrow-active)" : "url(#algo-arrow)"
                    }
                  />
                  {displayLabel ? (
                    <g>
                      <rect
                        x={labelPoint.x - pillW / 2}
                        y={labelPoint.y - 10}
                        width={pillW}
                        height={20}
                        rx={4}
                        fill="var(--bg-surface)"
                        stroke={
                          isSelected ? "var(--accent)" : "var(--border-default)"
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
                        className="pointer-events-none select-none font-mono text-[10px] font-medium"
                      >
                        {displayLabel}
                      </text>
                    </g>
                  ) : null}
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => (
              <FlowchartNode
                key={node.id}
                node={node}
                ariaLabel={t.nodeAria(t.flowNodeTypes[node.type].label, node.text)}
                isSelected={selectedNodeId === node.id}
                isConnectSource={connectingFromId === node.id}
                isConnecting={Boolean(connectingFromId)}
                onPointerDown={handleNodePointerDown}
                onSelect={handleSelectNode}
                onPortClick={handlePortClick}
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
