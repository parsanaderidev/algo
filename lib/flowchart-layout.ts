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

/**
 * Clean hierarchical BFS auto-layout for arbitrarily large flowcharts.
 * Places Start/root nodes at the top, spreads siblings evenly across X,
 * and stacks levels vertically with generous spacing so connectors stay readable.
 */
export function autoLayoutFlowchart<
  N extends { id: string; type: FlowNodeType; x: number; y: number },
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

  // Place disconnected nodes after the deepest level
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
  const colGap = 220;
  const rowGap = 104;
  const startY = 55;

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
