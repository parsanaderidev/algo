import { describe, expect, it } from "vitest";
import {
  buildEdgePath,
  getFlowBounds,
  getPortPoint,
} from "@/lib/flowchart-layout";

describe("flowchart-layout", () => {
  it("computes port coordinates for standard shapes", () => {
    const cond = { type: "condition" as const, x: 300, y: 200 };
    expect(getPortPoint(cond, "top")).toEqual({ x: 300, y: 158 });
    expect(getPortPoint(cond, "bottom")).toEqual({ x: 300, y: 242 });
    expect(getPortPoint(cond, "left")).toEqual({ x: 216, y: 200 });
    expect(getPortPoint(cond, "right")).toEqual({ x: 384, y: 200 });
  });

  it("builds straight vertical path when nodes align", () => {
    const from = { id: "a", type: "start" as const, x: 360, y: 60 };
    const to = { id: "b", type: "io" as const, x: 360, y: 155 };
    const edge = buildEdgePath(from, to);
    expect(edge.isBackEdge).toBe(false);
    expect(edge.d).toBe("M 360 84 L 360 129");
  });

  it("builds a left-rail loop back-edge when target is above source", () => {
    const from = { id: "b", type: "process" as const, x: 360, y: 460 };
    const to = { id: "a", type: "condition" as const, x: 360, y: 240 };
    const edge = buildEdgePath(from, to);
    expect(edge.isBackEdge).toBe(true);
    expect(edge.d).toContain("H 220");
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
});
