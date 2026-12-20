import type { AlgorithmDocument } from "@/types/algo";

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const STARTER_ALGORITHMS: Omit<AlgorithmDocument, "updatedAt">[] = [
  {
    id: "example-even-odd",
    title: "Even or Odd",
    steps: [
      { id: "s1", type: "start", text: "Start" },
      { id: "s2", type: "input", text: "Read number N" },
      { id: "s3", type: "condition", text: "If N mod 2 equals 0" },
      { id: "s4", type: "output", text: 'Print "Even"' },
      { id: "s5", type: "condition", text: "Otherwise" },
      { id: "s6", type: "output", text: 'Print "Odd"' },
      { id: "s7", type: "end", text: "End" },
    ],
    nodes: [
      { id: "n1", type: "start", text: "Start", x: 360, y: 60 },
      { id: "n2", type: "io", text: "Read N", x: 360, y: 155 },
      { id: "n3", type: "condition", text: "N mod 2 == 0 ?", x: 360, y: 270 },
      { id: "n4", type: "io", text: 'Print "Even"', x: 195, y: 390 },
      { id: "n5", type: "io", text: 'Print "Odd"', x: 525, y: 390 },
      { id: "n6", type: "end", text: "End", x: 360, y: 495 },
    ],
    edges: [
      { id: "e1", from: "n1", to: "n2" },
      { id: "e2", from: "n2", to: "n3" },
      { id: "e3", from: "n3", to: "n4", label: "Yes" },
      { id: "e4", from: "n3", to: "n5", label: "No" },
      { id: "e5", from: "n4", to: "n6" },
      { id: "e6", from: "n5", to: "n6" },
    ],
  },
  {
    id: "example-sum-n",
    title: "Sum 1 to N",
    steps: [
      { id: "s1", type: "start", text: "Start" },
      { id: "s2", type: "input", text: "Read N" },
      { id: "s3", type: "process", text: "sum = 0, i = 1" },
      { id: "s4", type: "loop", text: "While i <= N" },
      { id: "s5", type: "process", text: "sum = sum + i" },
      { id: "s6", type: "process", text: "i = i + 1" },
      { id: "s7", type: "output", text: "Print sum" },
      { id: "s8", type: "end", text: "End" },
    ],
    nodes: [
      { id: "n1", type: "start", text: "Start", x: 320, y: 45 },
      { id: "n2", type: "io", text: "Read N", x: 320, y: 125 },
      { id: "n3", type: "process", text: "sum = 0, i = 1", x: 320, y: 205 },
      { id: "n4", type: "condition", text: "i <= N ?", x: 320, y: 310 },
      { id: "n5", type: "process", text: "sum = sum + i", x: 320, y: 425 },
      { id: "n6", type: "process", text: "i = i + 1", x: 320, y: 505 },
      { id: "n7", type: "io", text: "Print sum", x: 560, y: 310 },
      { id: "n8", type: "end", text: "End", x: 560, y: 425 },
    ],
    edges: [
      { id: "e1", from: "n1", to: "n2" },
      { id: "e2", from: "n2", to: "n3" },
      { id: "e3", from: "n3", to: "n4" },
      { id: "e4", from: "n4", to: "n5", label: "Yes" },
      { id: "e5", from: "n5", to: "n6" },
      { id: "e6", from: "n6", to: "n4" },
      { id: "e7", from: "n4", to: "n7", label: "No" },
      { id: "e8", from: "n7", to: "n8" },
    ],
  },
  {
    id: "example-max-two",
    title: "Max of Two",
    steps: [
      { id: "s1", type: "start", text: "Start" },
      { id: "s2", type: "input", text: "Read A, B" },
      { id: "s3", type: "condition", text: "If A > B" },
      { id: "s4", type: "output", text: "Print A" },
      { id: "s5", type: "condition", text: "Otherwise" },
      { id: "s6", type: "output", text: "Print B" },
      { id: "s7", type: "end", text: "End" },
    ],
    nodes: [
      { id: "n1", type: "start", text: "Start", x: 360, y: 60 },
      { id: "n2", type: "io", text: "Read A, B", x: 360, y: 155 },
      { id: "n3", type: "condition", text: "A > B ?", x: 360, y: 270 },
      { id: "n4", type: "io", text: "Print A", x: 205, y: 390 },
      { id: "n5", type: "io", text: "Print B", x: 515, y: 390 },
      { id: "n6", type: "end", text: "End", x: 360, y: 495 },
    ],
    edges: [
      { id: "e1", from: "n1", to: "n2" },
      { id: "e2", from: "n2", to: "n3" },
      { id: "e3", from: "n3", to: "n4", label: "Yes" },
      { id: "e4", from: "n3", to: "n5", label: "No" },
      { id: "e5", from: "n4", to: "n6" },
      { id: "e6", from: "n5", to: "n6" },
    ],
  },
];

export function cloneStarterDocument(starterId: string): AlgorithmDocument {
  const template =
    STARTER_ALGORITHMS.find((item) => item.id === starterId) ??
    STARTER_ALGORITHMS[0];
  return {
    id: createId("doc"),
    title: template.title,
    steps: template.steps.map((s) => ({ ...s, id: createId("step") })),
    nodes: template.nodes.map((n) => ({ ...n })),
    edges: template.edges.map((e) => ({ ...e })),
    updatedAt: Date.now(),
  };
}

export function createEmptyDocument(title = "Untitled Algorithm"): AlgorithmDocument {
  const startId = createId("node");
  const endId = createId("node");
  return {
    id: createId("doc"),
    title,
    steps: [
      { id: createId("step"), type: "start", text: "Start" },
      { id: createId("step"), type: "end", text: "End" },
    ],
    nodes: [
      { id: startId, type: "start", text: "Start", x: 360, y: 120 },
      { id: endId, type: "end", text: "End", x: 360, y: 260 },
    ],
    edges: [{ id: createId("edge"), from: startId, to: endId }],
    updatedAt: Date.now(),
  };
}
