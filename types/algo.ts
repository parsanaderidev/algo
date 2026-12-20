export type StepType =
  | "start"
  | "input"
  | "output"
  | "process"
  | "condition"
  | "loop"
  | "end";

export interface AlgorithmStep {
  id: string;
  type: StepType;
  text: string;
}

export type FlowNodeType = "start" | "end" | "io" | "process" | "condition";

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  text: string;
  x: number;
  y: number;
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  fromSide?: "top" | "right" | "bottom" | "left";
  toSide?: "top" | "right" | "bottom" | "left";
}

export interface AlgorithmDocument {
  id: string;
  title: string;
  description?: string;
  steps: AlgorithmStep[];
  nodes: FlowNode[];
  edges: FlowEdge[];
  updatedAt: number;
}

export interface StepTypeMeta {
  value: StepType;
  label: string;
  shortLabel: string;
  placeholder: string;
}

export const STEP_TYPES: StepTypeMeta[] = [
  {
    value: "start",
    label: "Start",
    shortLabel: "Start",
    placeholder: "Start",
  },
  {
    value: "input",
    label: "Input",
    shortLabel: "Input",
    placeholder: "Read number N",
  },
  {
    value: "output",
    label: "Output",
    shortLabel: "Output",
    placeholder: 'Print "Result"',
  },
  {
    value: "process",
    label: "Process",
    shortLabel: "Process",
    placeholder: "sum = sum + i",
  },
  {
    value: "condition",
    label: "Condition",
    shortLabel: "If",
    placeholder: "If N mod 2 == 0",
  },
  {
    value: "loop",
    label: "Loop",
    shortLabel: "Loop",
    placeholder: "While i <= N",
  },
  {
    value: "end",
    label: "End",
    shortLabel: "End",
    placeholder: "End",
  },
];

export const STEP_TYPE_MAP: Record<StepType, StepTypeMeta> = STEP_TYPES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<StepType, StepTypeMeta>,
);

export interface FlowNodeTypeMeta {
  value: FlowNodeType;
  label: string;
  shapeName: string;
  defaultText: string;
}

export const FLOW_NODE_TYPES: FlowNodeTypeMeta[] = [
  {
    value: "start",
    label: "Start",
    shapeName: "Oval",
    defaultText: "Start",
  },
  {
    value: "io",
    label: "Input / Output",
    shapeName: "Parallelogram",
    defaultText: "Read N",
  },
  {
    value: "process",
    label: "Process",
    shapeName: "Rectangle",
    defaultText: "x = x + 1",
  },
  {
    value: "condition",
    label: "Decision",
    shapeName: "Diamond",
    defaultText: "N > 0 ?",
  },
  {
    value: "end",
    label: "End",
    shapeName: "Oval",
    defaultText: "End",
  },
];

export const FLOW_NODE_TYPE_MAP: Record<FlowNodeType, FlowNodeTypeMeta> =
  FLOW_NODE_TYPES.reduce(
    (acc, item) => {
      acc[item.value] = item;
      return acc;
    },
    {} as Record<FlowNodeType, FlowNodeTypeMeta>,
  );
