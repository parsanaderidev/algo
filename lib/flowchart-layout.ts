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

export interface Point {
  x: number;
  y: number;
}

export type Side = "top" | "right" | "bottom" | "left";

export function getPortPoint(
  node: { type: FlowNodeType; x: number; y: number },
  side: Side,
): Point {
  const { halfW, halfH } = NODE_DIMENSIONS[node.type];
  switch (side) {
    case "top":
      return { x: node.x, y: node.y - halfH };
    case "bottom":
      return { x: node.x, y: node.y + halfH };
    case "left":
      return {
        x: node.x - (node.type === "io" ? halfW - 9 : halfW),
        y: node.y,
      };
    case "right":
      return {
        x: node.x + (node.type === "io" ? halfW - 9 : halfW),
        y: node.y,
      };
  }
}

export interface EdgePathResult {
  d: string;
  labelPoint: Point;
  isBackEdge: boolean;
}

export function buildEdgePath(
  from: { id: string; type: FlowNodeType; x: number; y: number },
  to: { id: string; type: FlowNodeType; x: number; y: number },
  label?: string,
): EdgePathResult {
  const fromDim = NODE_DIMENSIONS[from.type];
  const toDim = NODE_DIMENSIONS[to.type];

  // Self loop
  if (from.id === to.id) {
    const start = getPortPoint(from, "right");
    const end = getPortPoint(from, "top");
    const d = `M ${start.x} ${start.y} H ${start.x + 44} V ${end.y - 26} H ${end.x} V ${end.y}`;
    return {
      d,
      labelPoint: { x: start.x + 44, y: (start.y + end.y - 26) / 2 },
      isBackEdge: true,
    };
  }

  // Loop / back-edge pointing upward to an ancestor above or beside
  if (to.y <= from.y - 10) {
    const loopLeft = from.x > to.x;
    const startSide: Side = loopLeft ? "left" : "left";
    const endSide: Side = "left";
    const start = getPortPoint(from, startSide);
    const end = getPortPoint(to, endSide);
    const railX = Math.min(start.x, end.x) - 56;
    const d = `M ${start.x} ${start.y} H ${railX} V ${end.y} H ${end.x}`;
    return {
      d,
      labelPoint: { x: railX, y: (start.y + end.y) / 2 },
      isBackEdge: true,
    };
  }

  // Mostly horizontal connection (e.g., Decision "No" branch going right)
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dy) < 42 && Math.abs(dx) > 40) {
    const start = getPortPoint(from, dx > 0 ? "right" : "left");
    const end = getPortPoint(to, dx > 0 ? "left" : "right");
    const d = `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
    return {
      d,
      labelPoint: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - 10 },
      isBackEdge: false,
    };
  }

  // Decision branching diagonally left/right
  if (from.type === "condition" && Math.abs(dx) > fromDim.halfW * 0.55) {
    const side: Side = dx > 0 ? "right" : "left";
    const start = getPortPoint(from, side);
    const end = getPortPoint(to, "top");
    const d = `M ${start.x} ${start.y} H ${end.x} V ${end.y}`;
    return {
      d,
      labelPoint: {
        x: start.x + (end.x - start.x) * 0.48,
        y: start.y - 10,
      },
      isBackEdge: false,
    };
  }

  // Merging back into an End or lower node from left/right
  if (Math.abs(dx) > toDim.halfW * 0.65 && dy > 25) {
    const start = getPortPoint(from, "bottom");
    const side: Side = dx > 0 ? "left" : "right";
    const end = getPortPoint(to, side);
    const midY = end.y;
    const d = `M ${start.x} ${start.y} V ${midY} H ${end.x}`;
    return {
      d,
      labelPoint: {
        x: start.x + (dx > 0 ? 18 : -18),
        y: start.y + (midY - start.y) * 0.45,
      },
      isBackEdge: false,
    };
  }

  // Standard vertical drop (straight or subtle elbow)
  const start = getPortPoint(from, "bottom");
  const end = getPortPoint(to, "top");
  if (Math.abs(dx) < 4) {
    return {
      d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
      labelPoint: {
        x: start.x + (label ? 20 : 0),
        y: (start.y + end.y) / 2,
      },
      isBackEdge: false,
    };
  }

  const midY = start.y + (end.y - start.y) / 2;
  const d = `M ${start.x} ${start.y} V ${midY} H ${end.x} V ${end.y}`;
  return {
    d,
    labelPoint: { x: (start.x + end.x) / 2, y: midY - 8 },
    isBackEdge: false,
  };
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
    const dim = NODE_DIMENSIONS[node.type];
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
