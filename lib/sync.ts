import { createId } from "@/lib/examples";
import type {
  AlgorithmStep,
  FlowEdge,
  FlowNode,
  FlowNodeType,
  StepType,
} from "@/types/algo";

function stepTypeToFlowType(stepType: StepType): FlowNodeType {
  switch (stepType) {
    case "start":
      return "start";
    case "end":
      return "end";
    case "input":
    case "output":
      return "io";
    case "condition":
    case "loop":
      return "condition";
    case "process":
    default:
      return "process";
  }
}

export function generateFlowchartFromSteps(steps: AlgorithmStep[]): {
  nodes: FlowNode[];
  edges: FlowEdge[];
} {
  const validSteps = steps.filter((step) => step.text.trim().length > 0);
  if (validSteps.length === 0) {
    const startId = createId("node");
    const endId = createId("node");
    return {
      nodes: [
        { id: startId, type: "start", text: "Start", x: 360, y: 100 },
        { id: endId, type: "end", text: "End", x: 360, y: 240 },
      ],
      edges: [{ id: createId("edge"), from: startId, to: endId }],
    };
  }

  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  const centerX = 360;
  let currentY = 65;

  const isOtherwiseStep = (step: AlgorithmStep) =>
    step.type === "condition" &&
    /^(else|otherwise)\b/i.test(step.text.trim());

  let i = 0;
  let prevNodeIds: string[] = [];

  while (i < validSteps.length) {
    const step = validSteps[i];

    // Pattern: Condition -> Yes branch -> Otherwise -> No branch
    if (
      step.type === "condition" &&
      !isOtherwiseStep(step) &&
      i + 3 < validSteps.length &&
      !isOtherwiseStep(validSteps[i + 1]) &&
      isOtherwiseStep(validSteps[i + 2])
    ) {
      const condId = createId("node");
      const yesId = createId("node");
      const noId = createId("node");

      nodes.push({
        id: condId,
        type: "condition",
        text: step.text.replace(/^if\s+/i, "").trim().replace(/\??$/, " ?"),
        x: centerX,
        y: currentY + 12,
      });

      for (const prevId of prevNodeIds) {
        edges.push({ id: createId("edge"), from: prevId, to: condId });
      }

      const branchY = currentY + 132;
      nodes.push({
        id: yesId,
        type: stepTypeToFlowType(validSteps[i + 1].type),
        text: validSteps[i + 1].text.trim(),
        x: centerX - 165,
        y: branchY,
      });
      nodes.push({
        id: noId,
        type: stepTypeToFlowType(validSteps[i + 3].type),
        text: validSteps[i + 3].text.trim(),
        x: centerX + 165,
        y: branchY,
      });

      edges.push({ id: createId("edge"), from: condId, to: yesId, label: "Yes" });
      edges.push({ id: createId("edge"), from: condId, to: noId, label: "No" });

      prevNodeIds = [yesId, noId];
      currentY = branchY + 105;
      i += 4;
      continue;
    }

    if (isOtherwiseStep(step)) {
      i += 1;
      continue;
    }

    const nodeType = stepTypeToFlowType(step.type);
    const nodeId = createId("node");
    const labelText =
      step.type === "condition" || step.type === "loop"
        ? step.text
            .replace(/^(if|while|for)\s+/i, "")
            .trim()
            .replace(/\??$/, " ?")
        : step.text.trim();

    if (nodeType === "condition") {
      currentY += 12;
    }

    nodes.push({
      id: nodeId,
      type: nodeType,
      text: labelText,
      x: centerX,
      y: currentY,
    });

    for (const prevId of prevNodeIds) {
      edges.push({ id: createId("edge"), from: prevId, to: nodeId });
    }

    prevNodeIds = [nodeId];
    currentY += nodeType === "condition" ? 114 : 92;
    i += 1;
  }

  return { nodes, edges };
}
