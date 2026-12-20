import type { AlgorithmDocument, FlowNodeType } from "@/types/algo";

export interface NodeDimensions {
  width: number;
  height: number;
  halfW: number;
  halfH: number;
}

export const NODE_DIMENSIONS: Record<FlowNodeType, NodeDimensions> = {
  start: { width: 132, height: 48, halfW: 66, halfH: 24 },
  end: { width: 132, height: 48, halfW: 66, halfH: 24 },
  io: { width: 164, height: 52, halfW: 82, halfH: 26 },
  process: { width: 160, height: 52, halfW: 80, halfH: 26 },
  condition: { width: 168, height: 84, halfW: 84, halfH: 42 },
};

/**
 * Dynamic node sizing so longer English or Persian labels always fit cleanly
 * inside their exact flowchart shape without clipping or awkward wrapping.
 */
export function getNodeDimensions(node: {
  type: FlowNodeType;
  text?: string;
}): NodeDimensions {
  const base = NODE_DIMENSIONS[node.type];
  const text = (node.text ?? "").trim();
  if (!text) return base;

  const isWideScript = /[\u0600-\u06ff]/.test(text);
  const charUnit = isWideScript ? 7.6 : 7.2;
  const lines = text.split(/\n/);
  const maxLineLen = Math.max(...lines.map((l) => l.length));
  const extraLines = Math.max(0, Math.min(2, lines.length - 1));

  if (node.type === "condition") {
    const neededW = Math.max(base.width, Math.min(260, Math.ceil(maxLineLen * charUnit + 74)));
    const neededH = Math.max(base.height, Math.min(132, Math.ceil(base.height + extraLines * 18 + (neededW - base.width) * 0.28)));
    return {
      width: neededW,
      height: neededH,
      halfW: neededW / 2,
      halfH: neededH / 2,
    };
  }

  const padding = node.type === "io" ? 56 : node.type === "start" || node.type === "end" ? 44 : 36;
  const neededW = Math.max(base.width, Math.min(280, Math.ceil(maxLineLen * charUnit + padding)));
  const neededH = Math.max(base.height, base.height + extraLines * 16);

  return {
    width: neededW,
    height: neededH,
    halfW: neededW / 2,
    halfH: neededH / 2,
  };
}

export interface Point {
  x: number;
  y: number;
}

export type Side = "top" | "right" | "bottom" | "left";

export function getPortPoint(
  node: { type: FlowNodeType; x: number; y: number; text?: string },
  side: Side,
): Point {
  const { halfW, halfH } = getNodeDimensions(node);
  switch (side) {
    case "top":
      return { x: node.x, y: node.y - halfH };
    case "bottom":
      return { x: node.x, y: node.y + halfH };
    case "left":
      return {
        x: node.x - (node.type === "io" ? halfW - 8 : halfW),
        y: node.y,
      };
    case "right":
      return {
        x: node.x + (node.type === "io" ? halfW - 8 : halfW),
        y: node.y,
      };
  }
}

/**
 * Helper to create an orthogonal SVG polyline path with smooth rounded corners.
 */
function buildRoundedPolyline(points: Point[], radius = 12): string {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1 || len2 < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const p1x = curr.x - (v1x / len1) * r;
    const p1y = curr.y - (v1y / len1) * r;
    const p2x = curr.x + (v2x / len2) * r;
    const p2y = curr.y + (v2y / len2) * r;

    d += ` L ${p1x} ${p1y} Q ${curr.x} ${curr.y} ${p2x} ${p2y}`;
  }

  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

export interface EdgePathResult {
  d: string;
  labelPoint: Point;
  isBackEdge: boolean;
}

export function buildEdgePath(
  from: { id: string; type: FlowNodeType; x: number; y: number; text?: string },
  to: { id: string; type: FlowNodeType; x: number; y: number; text?: string },
  fromSideOverride?: Side,
  toSideOverride?: Side,
): EdgePathResult {
  const fromDim = getNodeDimensions(from);
  const toDim = getNodeDimensions(to);

  // Self loop (smooth rounded loop on the right side)
  if (from.id === to.id) {
    const start = getPortPoint(from, "right");
    const end = getPortPoint(from, "top");
    const loopX = start.x + 48;
    const loopY = end.y - 28;
    const pts: Point[] = [
      start,
      { x: loopX, y: start.y },
      { x: loopX, y: loopY },
      { x: end.x, y: loopY },
      end,
    ];
    return {
      d: buildRoundedPolyline(pts, 14),
      labelPoint: { x: loopX, y: (start.y + loopY) / 2 },
      isBackEdge: true,
    };
  }

  // If user explicitly dragged from specific handles, respect them cleanly
  if (fromSideOverride && toSideOverride && to.y > from.y - 20) {
    const start = getPortPoint(from, fromSideOverride);
    const end = getPortPoint(to, toSideOverride);
    if (fromSideOverride === "bottom" && toSideOverride === "top" && Math.abs(start.x - end.x) < 4) {
      return {
        d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
        labelPoint: { x: start.x, y: (start.y + end.y) / 2 },
        isBackEdge: false,
      };
    }
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    const horizontalStart = fromSideOverride === "left" || fromSideOverride === "right";
    const horizontalEnd = toSideOverride === "left" || toSideOverride === "right";

    let pts: Point[];
    if (horizontalStart && !horizontalEnd) {
      pts = [start, { x: end.x, y: start.y }, end];
      return {
        d: buildRoundedPolyline(pts, 14),
        labelPoint: { x: (start.x + end.x) / 2, y: start.y },
        isBackEdge: false,
      };
    }
    if (!horizontalStart && horizontalEnd) {
      pts = [start, { x: start.x, y: end.y }, end];
      return {
        d: buildRoundedPolyline(pts, 14),
        labelPoint: { x: start.x, y: (start.y + end.y) / 2 },
        isBackEdge: false,
      };
    }
    if (horizontalStart && horizontalEnd) {
      pts = [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
      return {
        d: buildRoundedPolyline(pts, 14),
        labelPoint: { x: midX, y: midY },
        isBackEdge: false,
      };
    }
    pts = [start, { x: start.x, y: midY }, { x: end.x, y: midY }, end];
    return {
      d: buildRoundedPolyline(pts, 14),
      labelPoint: { x: midX, y: midY },
      isBackEdge: false,
    };
  }

  // Loop / back-edge pointing upward to a node above
  if (to.y <= from.y - 10) {
    const start = getPortPoint(from, fromSideOverride ?? "left");
    const end = getPortPoint(to, toSideOverride ?? "left");
    const railX = Math.min(start.x, end.x) - 54;
    const pts: Point[] = [
      start,
      { x: railX, y: start.y },
      { x: railX, y: end.y },
      end,
    ];
    return {
      d: buildRoundedPolyline(pts, 16),
      labelPoint: { x: railX, y: (start.y + end.y) / 2 },
      isBackEdge: true,
    };
  }

  const dx = to.x - from.x;
  const dy = to.y - from.y;

  // Mostly horizontal connection (e.g., Decision "No" branch going right/left)
  if (Math.abs(dy) < 42 && Math.abs(dx) > 40) {
    const start = getPortPoint(from, dx > 0 ? "right" : "left");
    const end = getPortPoint(to, dx > 0 ? "left" : "right");
    return {
      d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
      labelPoint: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
      isBackEdge: false,
    };
  }

  // Decision branching diagonally left/right: smooth rounded elbow, label RIGHT ON horizontal segment
  if (from.type === "condition" && Math.abs(dx) > fromDim.halfW * 0.55) {
    const side: Side = dx > 0 ? "right" : "left";
    const start = getPortPoint(from, side);
    const end = getPortPoint(to, "top");
    const pts: Point[] = [start, { x: end.x, y: start.y }, end];
    return {
      d: buildRoundedPolyline(pts, 16),
      labelPoint: {
        x: (start.x + end.x) / 2,
        y: start.y,
      },
      isBackEdge: false,
    };
  }

  // Merging back into an End or lower node from left/right
  if (Math.abs(dx) > toDim.halfW * 0.65 && dy > 25) {
    const start = getPortPoint(from, "bottom");
    const side: Side = dx > 0 ? "left" : "right";
    const end = getPortPoint(to, side);
    const pts: Point[] = [start, { x: start.x, y: end.y }, end];
    return {
      d: buildRoundedPolyline(pts, 16),
      labelPoint: {
        x: start.x,
        y: (start.y + end.y) / 2,
      },
      isBackEdge: false,
    };
  }

  // Standard vertical drop — straight when aligned, smooth rounded S-curve when offset
  const start = getPortPoint(from, "bottom");
  const end = getPortPoint(to, "top");
  if (Math.abs(dx) < 4) {
    return {
      d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
      labelPoint: {
        x: start.x,
        y: (start.y + end.y) / 2,
      },
      isBackEdge: false,
    };
  }

  const midY = start.y + (end.y - start.y) / 2;
  const pts: Point[] = [
    start,
    { x: start.x, y: midY },
    { x: end.x, y: midY },
    end,
  ];
  return {
    d: buildRoundedPolyline(pts, 14),
    labelPoint: { x: (start.x + end.x) / 2, y: midY },
    isBackEdge: false,
  };
}

/**
 * Smooth cubic Bezier path for live drag-to-connect rubber-band preview.
 */
export function buildPreviewPath(
  start: Point,
  end: Point,
  fromSide: Side,
  toSide?: Side,
): string {
  const dist = Math.max(36, Math.min(130, Math.hypot(end.x - start.x, end.y - start.y) * 0.45));
  let c1x = start.x;
  let c1y = start.y;
  if (fromSide === "top") c1y -= dist;
  if (fromSide === "bottom") c1y += dist;
  if (fromSide === "left") c1x -= dist;
  if (fromSide === "right") c1x += dist;

  let c2x = end.x;
  let c2y = end.y;
  if (toSide === "top") c2y -= dist;
  else if (toSide === "bottom") c2y += dist;
  else if (toSide === "left") c2x -= dist;
  else if (toSide === "right") c2x += dist;
  else {
    c2y = end.y - (end.y >= start.y ? dist * 0.4 : -dist * 0.4);
  }
  return `M ${start.x} ${start.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${end.x} ${end.y}`;
}

export interface SnapTarget {
  nodeId: string;
  side: Side;
  point: Point;
  distance: number;
}

const SNAP_SIDES: Side[] = ["top", "right", "bottom", "left"];

/**
 * Finds the nearest valid connection handle within `threshold` world units
 * for smooth magnetic snapping during drag-to-connect.
 */
export function findSnapTarget(
  cursor: Point,
  nodes: { id: string; type: FlowNodeType; x: number; y: number; text?: string }[],
  excludeNodeId: string,
  threshold = 34,
): SnapTarget | null {
  let best: SnapTarget | null = null;
  for (const node of nodes) {
    if (node.id === excludeNodeId) continue;
    for (const side of SNAP_SIDES) {
      const point = getPortPoint(node, side);
      const distance = Math.hypot(cursor.x - point.x, cursor.y - point.y);
      if (distance <= threshold && (!best || distance < best.distance)) {
        best = { nodeId: node.id, side, point, distance };
      }
    }
  }
  return best;
}

/**
 * Computes a clean directional SVG arrowhead triangle polygon at `tip`
 * pointing along `(dx, dy)`.
 */
export function buildArrowheadPoints(
  tip: Point,
  from: Point,
  size = 9,
  halfWidth = 4.5,
): string {
  const dx = tip.x - from.x;
  const dy = tip.y - from.y;
  const len = Math.hypot(dx, dy);
  const ux = len > 0.001 ? dx / len : 0;
  const uy = len > 0.001 ? dy / len : 1;
  const px = -uy;
  const py = ux;

  const baseX = tip.x - ux * size;
  const baseY = tip.y - uy * size;
  const leftX = baseX + px * halfWidth;
  const leftY = baseY + py * halfWidth;
  const rightX = baseX - px * halfWidth;
  const rightY = baseY - py * halfWidth;

  return `${tip.x},${tip.y} ${leftX},${leftY} ${rightX},${rightY}`;
}

export function getFlowBounds(doc: Pick<AlgorithmDocument, "nodes">): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
} {
  if (doc.nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 720, maxY: 480, width: 720, height: 480 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of doc.nodes) {
    const dim = getNodeDimensions(node);
    minX = Math.min(minX, node.x - dim.halfW);
    minY = Math.min(minY, node.y - dim.halfH);
    maxX = Math.max(maxX, node.x + dim.halfW);
    maxY = Math.max(maxY, node.y + dim.halfH);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Clean hierarchical BFS auto-layout for arbitrarily large flowcharts.
 */
export function autoLayoutFlowchart<
  N extends { id: string; type: FlowNodeType; x: number; y: number; text?: string },
  E extends { from: string; to: string },
>(nodes: N[], edges: E[]): N[] {
  if (nodes.length === 0) return nodes;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of nodes) {
    outgoing.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) continue;
    outgoing.get(edge.from)!.push(edge.to);
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
  }

  const startNode = nodes.find((n) => n.type === "start");
  const roots = [
    ...(startNode ? [startNode.id] : []),
    ...nodes
      .filter((n) => n.id !== startNode?.id && (inDegree.get(n.id) ?? 0) === 0)
      .map((n) => n.id),
  ];

  if (roots.length === 0) {
    roots.push(nodes[0].id);
  }

  const levelById = new Map<string, number>();
  const queue: string[] = [];

  for (const rootId of roots) {
    if (!levelById.has(rootId)) {
      levelById.set(rootId, 0);
      queue.push(rootId);
    }
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentLevel = levelById.get(current) ?? 0;
    for (const nextId of outgoing.get(current) ?? []) {
      if (!levelById.has(nextId)) {
        levelById.set(nextId, currentLevel + 1);
        queue.push(nextId);
      }
    }
  }

  let maxLevel = 0;
  for (const lvl of levelById.values()) {
    if (lvl > maxLevel) maxLevel = lvl;
  }
  for (const node of nodes) {
    if (!levelById.has(node.id)) {
      maxLevel += 1;
      levelById.set(node.id, maxLevel);
    }
  }

  const levels = new Map<number, N[]>();
  for (const node of nodes) {
    const lvl = levelById.get(node.id) ?? 0;
    if (!levels.has(lvl)) levels.set(lvl, []);
    levels.get(lvl)!.push(node);
  }

  const centerX = 360;
  const colGap = 230;
  const rowGap = 106;
  const startY = 58;

  const positions = new Map<string, { x: number; y: number }>();
  const sortedLevels = [...levels.keys()].sort((a, b) => a - b);

  for (const lvl of sortedLevels) {
    const row = levels.get(lvl)!;
    const totalWidth = (row.length - 1) * colGap;
    const y = startY + lvl * rowGap;
    row.forEach((node, idx) => {
      positions.set(node.id, {
        x: Math.round(centerX - totalWidth / 2 + idx * colGap),
        y,
      });
    });
  }

  return nodes.map((node) => {
    const pos = positions.get(node.id);
    return pos ? { ...node, x: pos.x, y: pos.y } : node;
  });
}
