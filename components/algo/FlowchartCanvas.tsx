"use client";

import { useMemo, useRef, useState } from "react";
import {
  Download,
  Maximize2,
  Plus,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { createId } from "@/lib/examples";
import { buildEdgePath, getFlowBounds } from "@/lib/flowchart-layout";
import {
  FLOW_NODE_TYPES,
  FLOW_NODE_TYPE_MAP,
  type FlowEdge,
  type FlowNode,
  type FlowNodeType,
} from "@/types/algo";
import { FlowchartInspector } from "@/components/algo/FlowchartInspector";
import { FlowchartNode } from "@/components/algo/FlowchartNode";

interface FlowchartCanvasProps {
  title: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  onChange: (nodes: FlowNode[], edges: FlowEdge[]) => void;
}

const GRID_SIZE = 10;

function snap(value: number): number {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

export function FlowchartCanvas({
  title,
  nodes,
  edges,
  onChange,
}: FlowchartCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const inspectorInputRef = useRef<HTMLInputElement>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);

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

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : null;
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
    const clampedY = Math.max(50, Math.min(800, y));

    const newNode: FlowNode = {
      id: createId("node"),
      type,
      text: FLOW_NODE_TYPE_MAP[type].defaultText,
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
                  ? edges.some((e) => e.from === selectedNode.id && e.label === "Yes")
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

  const handleUpdateNode = (id: string, patch: Partial<FlowNode>) => {
    onChange(
      nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
      edges,
    );
  };

  const handleDeleteNode = (id: string) => {
    onChange(
      nodes.filter((node) => node.id !== id),
      edges.filter((edge) => edge.from !== id && edge.to !== id),
    );
    if (selectedNodeId === id) setSelectedNodeId(null);
    if (connectingFromId === id) setConnectingFromId(null);
  };

  const handleStartConnect = (nodeId: string) => {
    if (connectingFromId === nodeId) {
      setConnectingFromId(null);
      return;
    }
    setConnectingFromId(nodeId);
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null);
  };

  const handlePortClick = (targetNodeId: string) => {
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
          (e) => e.from === connectingFromId && e.label === "Yes",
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
  };

  const handleUpdateEdgeLabel = (id: string, label: string) => {
    onChange(
      nodes,
      edges.map((edge) =>
        edge.id === id ? { ...edge, label: label || undefined } : edge,
      ),
    );
  };

  const handleDeleteEdge = (id: string) => {
    onChange(
      nodes,
      edges.filter((edge) => edge.id !== id),
    );
    if (selectedEdgeId === id) setSelectedEdgeId(null);
  };

  const handleNodePointerDown = (
    e: React.PointerEvent<SVGGElement>,
    node: FlowNode,
  ) => {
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
  };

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
      const nextX = snap(state.origX + (world.x - state.startX));
      const nextY = snap(state.origY + (world.y - state.startY));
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
  };

  const handleFitView = () => {
    const bounds = getFlowBounds({ nodes });
    const pad = 64;
    const w = bounds.width + pad * 2;
    const h = bounds.height + pad * 2;
    const nextZoom = Math.min(1.15, Math.max(0.5, Math.min(720 / w, 560 / h)));
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    setZoom(nextZoom);
    setPan({
      x: 360 - centerX * nextZoom,
      y: 280 - centerY * nextZoom,
    });
  };

  const handleExportSvg = () => {
    const bounds = getFlowBounds({ nodes });
    const pad = 56;
    const vx = Math.floor(bounds.minX - pad);
    const vy = Math.floor(bounds.minY - pad);
    const vw = Math.ceil(bounds.width + pad * 2);
    const vh = Math.ceil(bounds.height + pad * 2);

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
        const { d, labelPoint } = buildEdgePath(from, to, edge.label);
        const label = edge.label
          ? `<rect x="${labelPoint.x - 18}" y="${labelPoint.y - 9}" width="36" height="18" rx="4" fill="#ffffff" stroke="#e5e5e5" /><text x="${labelPoint.x}" y="${labelPoint.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="#525252">${escapeXml(edge.label)}</text>`
          : "";
        return `<path d="${d}" fill="none" stroke="#525252" stroke-width="1.5" marker-end="url(#arrow)" />${label}`;
      })
      .join("");

    const nodeMarkup = nodes
      .map((node) => {
        const text = escapeXml(node.text);
        if (node.type === "start" || node.type === "end") {
          return `<rect x="${node.x - 66}" y="${node.y - 24}" width="132" height="48" rx="24" fill="#ffffff" stroke="#171717" stroke-width="1.5" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#171717">${text}</text>`;
        }
        if (node.type === "io") {
          const pts = `${node.x - 66},${node.y - 26} ${node.x + 82},${node.y - 26} ${node.x + 66},${node.y + 26} ${node.x - 82},${node.y + 26}`;
          return `<polygon points="${pts}" fill="#ffffff" stroke="#171717" stroke-width="1.5" stroke-linejoin="round" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#171717">${text}</text>`;
        }
        if (node.type === "condition") {
          const pts = `${node.x},${node.y - 42} ${node.x + 84},${node.y} ${node.x},${node.y + 42} ${node.x - 84},${node.y}`;
          return `<polygon points="${pts}" fill="#ffffff" stroke="#171717" stroke-width="1.5" stroke-linejoin="round" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#171717">${text}</text>`;
        }
        return `<rect x="${node.x - 80}" y="${node.y - 26}" width="160" height="52" rx="6" fill="#ffffff" stroke="#171717" stroke-width="1.5" /><text x="${node.x}" y="${node.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#171717">${text}</text>`;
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
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "flowchart"}.svg`;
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
    } else if (e.key === "Escape") {
      setConnectingFromId(null);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  return (
    <section
      aria-label="Visual flowchart builder"
      onKeyDown={handleKeyDown}
      className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5"
    >
      {/* Top toolbar: add shapes + view controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="me-0.5 text-xs text-[var(--text-muted)]">Add:</span>
          {FLOW_NODE_TYPES.map((meta) => (
            <button
              key={meta.value}
              type="button"
              onClick={() => handleAddNode(meta.value)}
              title={`Add ${meta.label} (${meta.shapeName})`}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Plus className="h-3 w-3 opacity-70" strokeWidth={1.75} aria-hidden="true" />
              <span>{meta.value === "io" ? "I/O" : meta.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
            aria-label="Zoom out"
            title="Zoom out"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span className="w-10 text-center font-mono text-[11px] text-[var(--text-muted)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))}
            aria-label="Zoom in"
            title="Zoom in"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            aria-label="Fit flowchart to view"
            title="Fit view"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            disabled={nodes.length === 0}
            aria-label="Export flowchart as SVG"
            title="Export SVG"
            className="ms-1 inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">SVG</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="flowchart-grid-bg relative overflow-hidden rounded-lg border border-[var(--border-default)]">
        <svg
          ref={svgRef}
          viewBox="0 0 720 560"
          className="h-[460px] w-full touch-none select-none sm:h-[540px]"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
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
            {/* Connectors */}
            {edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const { d, labelPoint } = buildEdgePath(
                fromNode,
                toNode,
                edge.label,
              );
              const isSelected = selectedEdgeId === edge.id;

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
                  {/* Wider invisible hit target */}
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
                  {edge.label ? (
                    <g>
                      <rect
                        x={labelPoint.x - 19}
                        y={labelPoint.y - 10}
                        width={38}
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
                        {edge.label}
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
                isSelected={selectedNodeId === node.id}
                isConnectSource={connectingFromId === node.id}
                isConnecting={Boolean(connectingFromId)}
                onPointerDown={handleNodePointerDown}
                onSelect={(id) => {
                  setSelectedNodeId(id);
                  setSelectedEdgeId(null);
                }}
                onPortClick={handlePortClick}
                onDoubleClick={(id) => {
                  setSelectedNodeId(id);
                  setSelectedEdgeId(null);
                  window.setTimeout(() => {
                    inspectorInputRef.current?.focus();
                    inspectorInputRef.current?.select();
                  }, 0);
                }}
              />
            ))}
          </g>
        </svg>

        {nodes.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
              Add a shape above to begin your flowchart.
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
          Start / End
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
            <polygon points="3,1 15,1 13,9 1,9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          Input / Output
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">
            <rect x="1" y="1" width="14" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          Process
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
            <polygon points="7,1 13,6 7,11 1,6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          Decision
        </span>
      </div>
    </section>
  );
}
