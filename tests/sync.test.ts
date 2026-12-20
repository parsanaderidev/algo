import { describe, expect, it } from "vitest";
import { generateFlowchartFromSteps } from "@/lib/sync";
import type { AlgorithmStep } from "@/types/algo";

describe("generateFlowchartFromSteps", () => {
  it("generates a default start -> end flowchart for empty steps", () => {
    const { nodes, edges } = generateFlowchartFromSteps([]);
    expect(nodes).toHaveLength(2);
    expect(nodes[0].type).toBe("start");
    expect(nodes[1].type).toBe("end");
    expect(edges).toHaveLength(1);
  });

  it("creates Yes / No branches for Condition -> Otherwise pattern", () => {
    const steps: AlgorithmStep[] = [
      { id: "1", type: "start", text: "Start" },
      { id: "2", type: "input", text: "Read N" },
      { id: "3", type: "condition", text: "If N mod 2 == 0" },
      { id: "4", type: "output", text: 'Print "Even"' },
      { id: "5", type: "condition", text: "Otherwise" },
      { id: "6", type: "output", text: 'Print "Odd"' },
      { id: "7", type: "end", text: "End" },
    ];

    const { nodes, edges } = generateFlowchartFromSteps(steps);
    expect(nodes.filter((n) => n.type === "condition")).toHaveLength(1);
    expect(edges.some((e) => e.label === "Yes")).toBe(true);
    expect(edges.some((e) => e.label === "No")).toBe(true);
    expect(nodes[nodes.length - 1].type).toBe("end");
  });

  it("connects sequential steps linearly", () => {
    const steps: AlgorithmStep[] = [
      { id: "1", type: "start", text: "Start" },
      { id: "2", type: "process", text: "x = 1" },
      { id: "3", type: "output", text: "Print x" },
      { id: "4", type: "end", text: "End" },
    ];

    const { nodes, edges } = generateFlowchartFromSteps(steps);
    expect(nodes).toHaveLength(4);
    expect(edges).toHaveLength(3);
  });
});
