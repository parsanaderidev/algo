import { describe, expect, it } from "vitest";
import {
  buildArrowheadPoints,
  buildEdgePath,
  findSnapTarget,
  getFlowBounds,
  getNodeDimensions,
  getPortPoint,
} from "@/lib/flowchart-layout";

describe("flowchart-layout", () => {
  it("computes port coordinates for standard shapes", () => {
    const cond = { type: "condition" as const, x: 300, y: 200, text: "x > 0 ?" };
    expect(getPortPoint(cond, "top")).toEqual({ x: 300, y: 158 });
    expect(getPortPoint(cond, "bottom")).toEqual({ x: 300, y: 242 });
    expect(getPortPoint(cond, "left")).toEqual({ x: 216, y: 200 });
    expect(getPortPoint(cond, "right")).toEqual({ x: 384, y: 200 });
  });

  it("expands node dimensions dynamically for longer Persian or English labels", () => {
    const shortNode = { type: "process" as const, text: "x = 1" };
    const longPersian = { type: "process" as const, text: "مجموع همه اعداد زوج را محاسبه کن" };
    expect(getNodeDimensions(longPersian).width).toBeGreaterThan(
      getNodeDimensions(shortNode).width,
    );
  });

  it("builds straight vertical path when nodes align", () => {
    const from = { id: "a", type: "start" as const, x: 360, y: 60 };
    const to = { id: "b", type: "io" as const, x: 360, y: 155 };
    const edge = buildEdgePath(from, to);
    expect(edge.isBackEdge).toBe(false);
    expect(edge.d).toBe("M 360 84 L 360 129");
    expect(edge.labelPoint.x).toBe(360);
  });

  it("places condition branch labels directly ON the horizontal connector segment", () => {
    const from = { id: "c", type: "condition" as const, x: 360, y: 270, text: "N > 0 ?" };
    const to = { id: "y", type: "io" as const, x: 185, y: 390, text: "Yes" };
    const edge = buildEdgePath(from, to);
    // Label y sits EXACTLY on the horizontal line at from.y (270), not floating above/below
    expect(edge.labelPoint.y).toBe(270);
    // Uses smooth quadratic rounded corners (Q command)
    expect(edge.d).toContain("Q ");
  });

  it("builds a smooth rounded left-rail loop back-edge when target is above source", () => {
    const from = { id: "b", type: "process" as const, x: 360, y: 460 };
    const to = { id: "a", type: "condition" as const, x: 360, y: 240 };
    const edge = buildEdgePath(from, to);
    expect(edge.isBackEdge).toBe(true);
    expect(edge.d).toContain("Q ");
  });

  it("computes bounding box for nodes", () => {
    const bounds = getFlowBounds({
      nodes: [
        { id: "n1", type: "start", text: "Start", x: 360, y: 60 },
        { id: "n2", type: "end", text: "End", x: 360, y: 260 },
      ],
    });
    expect(bounds.minX).toBe(294);
    expect(bounds.maxX).toBe(426);
    expect(bounds.minY).toBe(36);
    expect(bounds.maxY).toBe(284);
  });

  it("magnetically snaps to the nearest valid target handle within threshold", () => {
    const nodes = [
      { id: "a", type: "start" as const, x: 360, y: 60, text: "Start" },
      { id: "b", type: "process" as const, x: 360, y: 200, text: "x = 1" },
    ];
    // Top port of node b is at (360, 174)
    const snap = findSnapTarget({ x: 368, y: 165 }, nodes, "a", 34);
    expect(snap).not.toBeNull();
    expect(snap?.nodeId).toBe("b");
    expect(snap?.side).toBe("top");
    expect(snap?.point).toEqual({ x: 360, y: 174 });

    // Outside threshold returns null
    expect(findSnapTarget({ x: 100, y: 100 }, nodes, "a", 34)).toBeNull();
  });

  it("generates a directional SVG arrowhead polygon pointing at tip", () => {
    const pts = buildArrowheadPoints({ x: 100, y: 200 }, { x: 100, y: 100 }, 10, 5);
    expect(pts).toContain("100,200");
  });
});
