import { createId } from "@/lib/examples";
import { PERSIAN_ALGO_TERMS } from "@/lib/i18n";
import type {
  AlgorithmDocument,
  AlgorithmStep,
  FlowEdge,
  FlowNode,
  FlowNodeType,
  StepType,
} from "@/types/algo";

export type TemplateCategory = "basic" | "conditions" | "loops" | "classic";

export interface AlgorithmTemplate {
  id: string;
  category: TemplateCategory;
  title: { en: string; fa: string };
  description: { en: string; fa: string };
  steps: { type: StepType; text: string }[];
  nodes: { id: string; type: FlowNodeType; text: string; x: number; y: number }[];
  edges: { from: string; to: string; label?: string }[];
}

export const TEMPLATE_CATEGORIES: {
  id: TemplateCategory;
  label: { en: string; fa: string };
}[] = [
  { id: "basic", label: { en: "Basic", fa: "پایه" } },
  { id: "conditions", label: { en: "Conditions", fa: "شرط‌ها" } },
  { id: "loops", label: { en: "Loops", fa: "حلقه‌ها" } },
  { id: "classic", label: { en: "Arrays & Classic", fa: "آرایه و کلاسیک" } },
];

// Compact builders for clean, bug-free standard topologies
function linearFlow(
  items: { type: FlowNodeType; text: string }[],
): Pick<AlgorithmTemplate, "nodes" | "edges"> {
  const nodes = items.map((item, i) => ({
    id: `n${i + 1}`,
    type: item.type,
    text: item.text,
    x: 360,
    y: 55 + i * 94,
  }));
  const edges = items.slice(0, -1).map((_, i) => ({
    from: `n${i + 1}`,
    to: `n${i + 2}`,
  }));
  return { nodes, edges };
}

function branchFlow(
  pre: { type: FlowNodeType; text: string }[],
  cond: string,
  yes: { type: FlowNodeType; text: string },
  no: { type: FlowNodeType; text: string },
  endText = "End",
): Pick<AlgorithmTemplate, "nodes" | "edges"> {
  const nodes: AlgorithmTemplate["nodes"] = pre.map((item, i) => ({
    id: `n${i + 1}`,
    type: item.type,
    text: item.text,
    x: 360,
    y: 55 + i * 92,
  }));
  const edges: AlgorithmTemplate["edges"] = pre.slice(0, -1).map((_, i) => ({
    from: `n${i + 1}`,
    to: `n${i + 2}`,
  }));
  const condY = 55 + pre.length * 92 + 18;
  const branchY = condY + 118;
  const endY = branchY + 104;
  const condId = "nc";
  const yesId = "ny";
  const noId = "nn";
  const endId = "ne";

  nodes.push(
    { id: condId, type: "condition", text: cond, x: 360, y: condY },
    { id: yesId, type: yes.type, text: yes.text, x: 185, y: branchY },
    { id: noId, type: no.type, text: no.text, x: 535, y: branchY },
    { id: endId, type: "end", text: endText, x: 360, y: endY },
  );

  if (pre.length > 0) {
    edges.push({ from: `n${pre.length}`, to: condId });
  }
  edges.push(
    { from: condId, to: yesId, label: "Yes" },
    { from: condId, to: noId, label: "No" },
    { from: yesId, to: endId },
    { from: noId, to: endId },
  );

  return { nodes, edges };
}

function loopFlow(
  pre: { type: FlowNodeType; text: string }[],
  cond: string,
  body: { type: FlowNodeType; text: string }[],
  after: { type: FlowNodeType; text: string },
  endText = "End",
): Pick<AlgorithmTemplate, "nodes" | "edges"> {
  const nodes: AlgorithmTemplate["nodes"] = pre.map((item, i) => ({
    id: `n${i + 1}`,
    type: item.type,
    text: item.text,
    x: 310,
    y: 48 + i * 82,
  }));
  const edges: AlgorithmTemplate["edges"] = pre.slice(0, -1).map((_, i) => ({
    from: `n${i + 1}`,
    to: `n${i + 2}`,
  }));

  const condY = 48 + pre.length * 82 + 18;
  const condId = "nc";
  nodes.push({ id: condId, type: "condition", text: cond, x: 310, y: condY });
  if (pre.length > 0) edges.push({ from: `n${pre.length}`, to: condId });

  body.forEach((b, idx) => {
    const bid = `nb${idx + 1}`;
    nodes.push({
      id: bid,
      type: b.type,
      text: b.text,
      x: 310,
      y: condY + 108 + idx * 82,
    });
    if (idx === 0) {
      edges.push({ from: condId, to: bid, label: "Yes" });
    } else {
      edges.push({ from: `nb${idx}`, to: bid });
    }
  });
  if (body.length > 0) {
    edges.push({ from: `nb${body.length}`, to: condId });
  }

  nodes.push(
    { id: "na", type: after.type, text: after.text, x: 560, y: condY },
    { id: "ne", type: "end", text: endText, x: 560, y: condY + 108 },
  );
  edges.push(
    { from: condId, to: "na", label: "No" },
    { from: "na", to: "ne" },
  );
  return { nodes, edges };
}

export const ALGORITHM_TEMPLATES: AlgorithmTemplate[] = [
  // === BASIC ===
  {
    id: "tpl-hello-world",
    category: "basic",
    title: { en: "Print Hello World", fa: "چاپ سلام دنیا" },
    description: {
      en: "Minimal output algorithm.",
      fa: "ساده‌ترین الگوریتم نمایش خروجی.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "output", text: 'Print "Hello, World!"' },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: 'Print "Hello, World!"' },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-read-print",
    category: "basic",
    title: { en: "Read and Print a Number", fa: "خواندن و چاپ عدد" },
    description: {
      en: "Reads a single value and prints it back.",
      fa: "یک عدد را می‌خواند و نمایش می‌دهد.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "output", text: "Print N" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read N" },
      { type: "io", text: "Print N" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-add-two",
    category: "basic",
    title: { en: "Add Two Numbers", fa: "جمع دو عدد" },
    description: {
      en: "Computes the sum of A and B.",
      fa: "مجموع دو عدد A و B را محاسبه می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "process", text: "sum = A + B" },
      { type: "output", text: "Print sum" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B" },
      { type: "process", text: "sum = A + B" },
      { type: "io", text: "Print sum" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-subtract-two",
    category: "basic",
    title: { en: "Subtract Two Numbers", fa: "تفریق دو عدد" },
    description: {
      en: "Computes the difference A - B.",
      fa: "اختلاف A - B را محاسبه می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "process", text: "diff = A - B" },
      { type: "output", text: "Print diff" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B" },
      { type: "process", text: "diff = A - B" },
      { type: "io", text: "Print diff" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-multiply-two",
    category: "basic",
    title: { en: "Multiply Two Numbers", fa: "ضرب دو عدد" },
    description: {
      en: "Computes the product A * B.",
      fa: "حاصل‌ضرب A × B را حساب می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "process", text: "prod = A * B" },
      { type: "output", text: "Print prod" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B" },
      { type: "process", text: "prod = A * B" },
      { type: "io", text: "Print prod" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-average",
    category: "basic",
    title: { en: "Calculate Average", fa: "محاسبهٔ میانگین" },
    description: {
      en: "Finds the arithmetic mean of three numbers.",
      fa: "میانگین حسابی سه عدد را می‌یابد.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B, C" },
      { type: "process", text: "avg = (A + B + C) / 3" },
      { type: "output", text: "Print avg" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B, C" },
      { type: "process", text: "avg = (A + B + C) / 3" },
      { type: "io", text: "Print avg" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-swap",
    category: "basic",
    title: { en: "Swap Two Variables", fa: "جابه‌جایی دو متغیر" },
    description: {
      en: "Swaps values using a temporary variable.",
      fa: "مقدار دو متغیر را با متغیر کمکی عوض می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "process", text: "temp = A" },
      { type: "process", text: "A = B" },
      { type: "process", text: "B = temp" },
      { type: "output", text: "Print A, B" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B" },
      { type: "process", text: "temp = A" },
      { type: "process", text: "A = B" },
      { type: "process", text: "B = temp" },
      { type: "io", text: "Print A, B" },
      { type: "end", text: "End" },
    ]),
  },

  // === CONDITIONS ===
  {
    id: "tpl-even-odd",
    category: "conditions",
    title: { en: "Check Even or Odd", fa: "بررسی زوج یا فرد" },
    description: {
      en: "Uses modulo 2 to classify an integer.",
      fa: "با باقیمانده بر ۲ زوج یا فرد بودن عدد را می‌سنجد.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "condition", text: "If N mod 2 == 0" },
      { type: "output", text: 'Print "Even"' },
      { type: "condition", text: "Otherwise" },
      { type: "output", text: 'Print "Odd"' },
      { type: "end", text: "End" },
    ],
    ...branchFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
      ],
      "N mod 2 == 0 ?",
      { type: "io", text: 'Print "Even"' },
      { type: "io", text: 'Print "Odd"' },
    ),
  },
  {
    id: "tpl-pos-neg-zero",
    category: "conditions",
    title: { en: "Positive, Negative, or Zero", fa: "مثبت، منفی یا صفر" },
    description: {
      en: "Classifies a number's sign.",
      fa: "علامت یک عدد را تعیین می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "condition", text: "If N > 0" },
      { type: "output", text: 'Print "Positive"' },
      { type: "condition", text: "Else if N < 0" },
      { type: "output", text: 'Print "Negative"' },
      { type: "condition", text: "Otherwise" },
      { type: "output", text: 'Print "Zero"' },
      { type: "end", text: "End" },
    ],
    nodes: [
      { id: "n1", type: "start", text: "Start", x: 360, y: 50 },
      { id: "n2", type: "io", text: "Read N", x: 360, y: 138 },
      { id: "c1", type: "condition", text: "N > 0 ?", x: 360, y: 245 },
      { id: "o1", type: "io", text: '"Positive"', x: 175, y: 360 },
      { id: "c2", type: "condition", text: "N < 0 ?", x: 525, y: 360 },
      { id: "o2", type: "io", text: '"Negative"', x: 400, y: 475 },
      { id: "o3", type: "io", text: '"Zero"', x: 640, y: 475 },
      { id: "ne", type: "end", text: "End", x: 360, y: 565 },
    ],
    edges: [
      { from: "n1", to: "n2" },
      { from: "n2", to: "c1" },
      { from: "c1", to: "o1", label: "Yes" },
      { from: "c1", to: "c2", label: "No" },
      { from: "c2", to: "o2", label: "Yes" },
      { from: "c2", to: "o3", label: "No" },
      { from: "o1", to: "ne" },
      { from: "o2", to: "ne" },
      { from: "o3", to: "ne" },
    ],
  },
  {
    id: "tpl-max-two",
    category: "conditions",
    title: { en: "Larger of Two Numbers", fa: "بزرگ‌ترین بین دو عدد" },
    description: {
      en: "Compares A and B and prints the larger.",
      fa: "دو عدد را مقایسه و بزرگ‌تر را چاپ می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "condition", text: "If A > B" },
      { type: "output", text: "Print A" },
      { type: "condition", text: "Otherwise" },
      { type: "output", text: "Print B" },
      { type: "end", text: "End" },
    ],
    ...branchFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read A, B" },
      ],
      "A > B ?",
      { type: "io", text: "Print A" },
      { type: "io", text: "Print B" },
    ),
  },
  {
    id: "tpl-max-three",
    category: "conditions",
    title: { en: "Largest of Three Numbers", fa: "بزرگ‌ترین بین سه عدد" },
    description: {
      en: "Finds the maximum among A, B, and C.",
      fa: "بیشینهٔ سه عدد را پیدا می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B, C" },
      { type: "process", text: "max = A" },
      { type: "condition", text: "If B > max" },
      { type: "process", text: "max = B" },
      { type: "condition", text: "If C > max" },
      { type: "process", text: "max = C" },
      { type: "output", text: "Print max" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B, C" },
      { type: "process", text: "max = A" },
      { type: "condition", text: "B > max ?" },
      { type: "process", text: "max = B" },
      { type: "condition", text: "C > max ?" },
      { type: "process", text: "max = C" },
      { type: "io", text: "Print max" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-leap-year",
    category: "conditions",
    title: { en: "Check Leap Year", fa: "بررسی سال کبیسه" },
    description: {
      en: "Determines whether a Gregorian year is leap.",
      fa: "کبیسه بودن یک سال میلادی را بررسی می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read year" },
      { type: "condition", text: "If (year % 4 == 0 and year % 100 != 0) or year % 400 == 0" },
      { type: "output", text: 'Print "Leap Year"' },
      { type: "condition", text: "Otherwise" },
      { type: "output", text: 'Print "Not Leap"' },
      { type: "end", text: "End" },
    ],
    ...branchFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read year" },
      ],
      "year % 4 == 0 ?",
      { type: "io", text: '"Leap Year"' },
      { type: "io", text: '"Not Leap"' },
    ),
  },
  {
    id: "tpl-grade",
    category: "conditions",
    title: { en: "Grade Classification", fa: "رتبه‌بندی نمره" },
    description: {
      en: "Checks pass or fail based on score.",
      fa: "قبولی یا مردودی را بر اساس نمره تعیین می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read score" },
      { type: "condition", text: "If score >= 60" },
      { type: "output", text: 'Print "Pass"' },
      { type: "condition", text: "Otherwise" },
      { type: "output", text: 'Print "Fail"' },
      { type: "end", text: "End" },
    ],
    ...branchFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read score" },
      ],
      "score >= 60 ?",
      { type: "io", text: 'Print "Pass"' },
      { type: "io", text: 'Print "Fail"' },
    ),
  },
  {
    id: "tpl-divisible",
    category: "conditions",
    title: { en: "Check Divisibility", fa: "بررسی بخش‌پذیری" },
    description: {
      en: "Checks if A is evenly divisible by B.",
      fa: "بررسی می‌کند آیا A بر B بخش‌پذیر است.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "condition", text: "If A mod B == 0" },
      { type: "output", text: 'Print "Divisible"' },
      { type: "condition", text: "Otherwise" },
      { type: "output", text: 'Print "Not Divisible"' },
      { type: "end", text: "End" },
    ],
    ...branchFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read A, B" },
      ],
      "A mod B == 0 ?",
      { type: "io", text: '"Divisible"' },
      { type: "io", text: '"Not Divisible"' },
    ),
  },

  // === LOOPS ===
  {
    id: "tpl-print-1-n",
    category: "loops",
    title: { en: "Print Numbers 1 to N", fa: "چاپ اعداد ۱ تا N" },
    description: {
      en: "Prints integers sequentially up to N.",
      fa: "اعداد صحیح را از ۱ تا N چاپ می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "i = 1" },
      { type: "loop", text: "While i <= N" },
      { type: "output", text: "Print i" },
      { type: "process", text: "i = i + 1" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "i = 1" },
      ],
      "i <= N ?",
      [
        { type: "io", text: "Print i" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: 'Print "Done"' },
    ),
  },
  {
    id: "tpl-sum-n",
    category: "loops",
    title: { en: "Sum Numbers 1 to N", fa: "مجموع اعداد ۱ تا N" },
    description: {
      en: "Accumulates the sum of 1..N.",
      fa: "حاصل جمع اعداد ۱ تا N را حساب می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "sum = 0, i = 1" },
      { type: "loop", text: "While i <= N" },
      { type: "process", text: "sum = sum + i" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print sum" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "sum = 0, i = 1" },
      ],
      "i <= N ?",
      [
        { type: "process", text: "sum = sum + i" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print sum" },
    ),
  },
  {
    id: "tpl-factorial",
    category: "loops",
    title: { en: "Calculate Factorial", fa: "محاسبهٔ فاکتوریل" },
    description: {
      en: "Computes N! using a loop.",
      fa: "مقدار !N را با حلقه محاسبه می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "fact = 1, i = 1" },
      { type: "loop", text: "While i <= N" },
      { type: "process", text: "fact = fact * i" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print fact" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "fact = 1, i = 1" },
      ],
      "i <= N ?",
      [
        { type: "process", text: "fact = fact * i" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print fact" },
    ),
  },
  {
    id: "tpl-multiplication-table",
    category: "loops",
    title: { en: "Multiplication Table", fa: "جدول ضرب یک عدد" },
    description: {
      en: "Prints N × 1 through N × 10.",
      fa: "ضرب عدد N در ۱ تا ۱۰ را چاپ می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "i = 1" },
      { type: "loop", text: "While i <= 10" },
      { type: "output", text: "Print N * i" },
      { type: "process", text: "i = i + 1" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "i = 1" },
      ],
      "i <= 10 ?",
      [
        { type: "io", text: "Print N * i" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: 'Print "Done"' },
    ),
  },
  {
    id: "tpl-count-digits",
    category: "loops",
    title: { en: "Count Digits", fa: "شمارش ارقام عدد" },
    description: {
      en: "Counts base-10 digits in a positive integer.",
      fa: "تعداد ارقام یک عدد مثبت را می‌شمارد.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "count = 0" },
      { type: "loop", text: "While N > 0" },
      { type: "process", text: "N = N div 10" },
      { type: "process", text: "count = count + 1" },
      { type: "output", text: "Print count" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "count = 0" },
      ],
      "N > 0 ?",
      [
        { type: "process", text: "N = N div 10" },
        { type: "process", text: "count = count + 1" },
      ],
      { type: "io", text: "Print count" },
    ),
  },
  {
    id: "tpl-reverse-number",
    category: "loops",
    title: { en: "Reverse a Number", fa: "معکوس کردن عدد" },
    description: {
      en: "Reverses the digits of an integer.",
      fa: "ارقام یک عدد را برعکس می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "rev = 0" },
      { type: "loop", text: "While N > 0" },
      { type: "process", text: "rev = rev * 10 + (N % 10)" },
      { type: "process", text: "N = N div 10" },
      { type: "output", text: "Print rev" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "rev = 0" },
      ],
      "N > 0 ?",
      [
        { type: "process", text: "rev = rev*10 + N%10" },
        { type: "process", text: "N = N div 10" },
      ],
      { type: "io", text: "Print rev" },
    ),
  },
  {
    id: "tpl-power",
    category: "loops",
    title: { en: "Calculate Power (A^B)", fa: "محاسبهٔ توان" },
    description: {
      en: "Multiplies base A by itself B times.",
      fa: "عدد A را B بار در خودش ضرب می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "process", text: "res = 1, i = 1" },
      { type: "loop", text: "While i <= B" },
      { type: "process", text: "res = res * A" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print res" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read A, B" },
        { type: "process", text: "res = 1, i = 1" },
      ],
      "i <= B ?",
      [
        { type: "process", text: "res = res * A" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print res" },
    ),
  },
  {
    id: "tpl-print-even",
    category: "loops",
    title: { en: "Print Even Numbers", fa: "چاپ اعداد زوج" },
    description: {
      en: "Prints all even integers up to N.",
      fa: "همهٔ اعداد زوج تا N را چاپ می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "i = 2" },
      { type: "loop", text: "While i <= N" },
      { type: "output", text: "Print i" },
      { type: "process", text: "i = i + 2" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "i = 2" },
      ],
      "i <= N ?",
      [
        { type: "io", text: "Print i" },
        { type: "process", text: "i = i + 2" },
      ],
      { type: "io", text: 'Print "Done"' },
    ),
  },
  {
    id: "tpl-print-odd",
    category: "loops",
    title: { en: "Print Odd Numbers", fa: "چاپ اعداد فرد" },
    description: {
      en: "Prints all odd integers up to N.",
      fa: "همهٔ اعداد فرد تا N را چاپ می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "i = 1" },
      { type: "loop", text: "While i <= N" },
      { type: "output", text: "Print i" },
      { type: "process", text: "i = i + 2" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "i = 1" },
      ],
      "i <= N ?",
      [
        { type: "io", text: "Print i" },
        { type: "process", text: "i = i + 2" },
      ],
      { type: "io", text: 'Print "Done"' },
    ),
  },

  // === CLASSIC & ARRAYS ===
  {
    id: "tpl-fibonacci",
    category: "classic",
    title: { en: "Fibonacci Sequence", fa: "دنبالهٔ فیبوناچی" },
    description: {
      en: "Generates the first N Fibonacci terms.",
      fa: "N جملهٔ نخست دنبالهٔ فیبوناچی را تولید می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "a = 0, b = 1, i = 1" },
      { type: "loop", text: "While i <= N" },
      { type: "output", text: "Print a" },
      { type: "process", text: "next = a + b, a = b, b = next" },
      { type: "process", text: "i = i + 1" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "a=0, b=1, i=1" },
      ],
      "i <= N ?",
      [
        { type: "io", text: "Print a" },
        { type: "process", text: "a, b = b, a+b; i++" },
      ],
      { type: "io", text: 'Print "Done"' },
    ),
  },
  {
    id: "tpl-prime",
    category: "classic",
    title: { en: "Prime Number Check", fa: "تشخیص عدد اول" },
    description: {
      en: "Tests if N has any divisor between 2 and √N.",
      fa: "اول بودن عدد N را با بررسی مقسوم‌علیه‌ها می‌سنجد.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read N" },
      { type: "process", text: "isPrime = true, i = 2" },
      { type: "loop", text: "While i * i <= N" },
      { type: "condition", text: "If N mod i == 0" },
      { type: "process", text: "isPrime = false" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print isPrime" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read N" },
        { type: "process", text: "isPrime=true, i=2" },
      ],
      "i * i <= N ?",
      [
        { type: "condition", text: "N % i == 0 ?" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print isPrime" },
    ),
  },
  {
    id: "tpl-gcd",
    category: "classic",
    title: { en: "Greatest Common Divisor", fa: "بزرگ‌ترین مقسوم‌علیه مشترک (ب.م.م)" },
    description: {
      en: "Euclidean algorithm for GCD(A, B).",
      fa: "الگوریتم اقلیدسی برای محاسبهٔ ب.م.م.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "loop", text: "While B != 0" },
      { type: "process", text: "temp = B" },
      { type: "process", text: "B = A mod B" },
      { type: "process", text: "A = temp" },
      { type: "output", text: "Print A" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read A, B" },
      ],
      "B != 0 ?",
      [
        { type: "process", text: "temp = B" },
        { type: "process", text: "B = A%B, A = temp" },
      ],
      { type: "io", text: "Print A" },
    ),
  },
  {
    id: "tpl-lcm",
    category: "classic",
    title: { en: "Least Common Multiple", fa: "کوچک‌ترین مضرب مشترک (ک.م.م)" },
    description: {
      en: "Uses (A × B) / GCD(A, B).",
      fa: "محاسبهٔ ک.م.م از طریق ب.م.م.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read A, B" },
      { type: "process", text: "g = GCD(A, B)" },
      { type: "process", text: "lcm = (A * B) / g" },
      { type: "output", text: "Print lcm" },
      { type: "end", text: "End" },
    ],
    ...linearFlow([
      { type: "start", text: "Start" },
      { type: "io", text: "Read A, B" },
      { type: "process", text: "g = GCD(A, B)" },
      { type: "process", text: "lcm = (A * B) / g" },
      { type: "io", text: "Print lcm" },
      { type: "end", text: "End" },
    ]),
  },
  {
    id: "tpl-array-max",
    category: "classic",
    title: { en: "Find Maximum in Array", fa: "بیشینه در آرایه" },
    description: {
      en: "Scans an array to locate its largest element.",
      fa: "بزرگ‌ترین عنصر آرایه را پیدا می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read arr, n" },
      { type: "process", text: "max = arr[0], i = 1" },
      { type: "loop", text: "While i < n" },
      { type: "condition", text: "If arr[i] > max" },
      { type: "process", text: "max = arr[i]" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print max" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read arr, n" },
        { type: "process", text: "max=arr[0], i=1" },
      ],
      "i < n ?",
      [
        { type: "process", text: "if arr[i]>max: max=arr[i]" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print max" },
    ),
  },
  {
    id: "tpl-array-sum",
    category: "classic",
    title: { en: "Calculate Array Sum", fa: "مجموع عناصر آرایه" },
    description: {
      en: "Adds all elements in an array.",
      fa: "تمام عناصر یک آرایه را جمع می‌زند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read arr, n" },
      { type: "process", text: "sum = 0, i = 0" },
      { type: "loop", text: "While i < n" },
      { type: "process", text: "sum = sum + arr[i]" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print sum" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read arr, n" },
        { type: "process", text: "sum=0, i=0" },
      ],
      "i < n ?",
      [
        { type: "process", text: "sum = sum + arr[i]" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print sum" },
    ),
  },
  {
    id: "tpl-linear-search",
    category: "classic",
    title: { en: "Linear Search", fa: "جست‌وجوی خطی" },
    description: {
      en: "Searches sequentially for target in arr.",
      fa: "مقدار هدف را به‌صورت ترتیبی در آرایه می‌جوید.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read arr, n, target" },
      { type: "process", text: "i = 0, found = -1" },
      { type: "loop", text: "While i < n" },
      { type: "condition", text: "If arr[i] == target" },
      { type: "process", text: "found = i" },
      { type: "process", text: "i = i + 1" },
      { type: "output", text: "Print found" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read arr, n, key" },
        { type: "process", text: "i=0, found=-1" },
      ],
      "i < n ?",
      [
        { type: "process", text: "if arr[i]==key: found=i" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print found" },
    ),
  },
  {
    id: "tpl-binary-search",
    category: "classic",
    title: { en: "Binary Search", fa: "جست‌وجوی دودویی" },
    description: {
      en: "Searches a sorted array in O(log n).",
      fa: "جست‌وجوی سریع در آرایهٔ مرتب.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read sorted arr, target" },
      { type: "process", text: "low = 0, high = n - 1" },
      { type: "loop", text: "While low <= high" },
      { type: "process", text: "mid = (low + high) div 2" },
      { type: "condition", text: "Compare arr[mid] with target" },
      { type: "output", text: "Print mid or -1" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read arr, target" },
        { type: "process", text: "low=0, high=n-1" },
      ],
      "low <= high ?",
      [
        { type: "process", text: "mid = (low+high) div 2" },
        { type: "process", text: "Update low or high" },
      ],
      { type: "io", text: "Print result" },
    ),
  },
  {
    id: "tpl-bubble-sort",
    category: "classic",
    title: { en: "Bubble Sort", fa: "مرتب‌سازی حبابی" },
    description: {
      en: "Repeatedly swaps adjacent out-of-order elements.",
      fa: "عناصر مجاور نامرتب را تا مرتب شدن جابه‌جا می‌کند.",
    },
    steps: [
      { type: "start", text: "Start" },
      { type: "input", text: "Read arr, n" },
      { type: "loop", text: "For i = 0 to n - 2" },
      { type: "loop", text: "For j = 0 to n - i - 2" },
      { type: "condition", text: "If arr[j] > arr[j + 1]" },
      { type: "process", text: "Swap arr[j], arr[j + 1]" },
      { type: "output", text: "Print arr" },
      { type: "end", text: "End" },
    ],
    ...loopFlow(
      [
        { type: "start", text: "Start" },
        { type: "io", text: "Read arr, n" },
        { type: "process", text: "i = 0" },
      ],
      "i < n - 1 ?",
      [
        { type: "process", text: "Swap out-of-order pairs" },
        { type: "process", text: "i = i + 1" },
      ],
      { type: "io", text: "Print arr" },
    ),
  },
];

/**
 * Localizes built-in template step and flowchart node text into natural Persian
 * when instantiating a template in Persian mode, while keeping variables and
 * mathematical expressions intact. Never mutates existing user documents.
 */
export function localizeTemplateText(text: string, locale: "en" | "fa"): string {
  if (locale === "en") return text;

  const exactMap: Record<string, string> = {
    Start: PERSIAN_ALGO_TERMS.Start,
    End: PERSIAN_ALGO_TERMS.End,
    Otherwise: PERSIAN_ALGO_TERMS.Otherwise,
    'Print "Hello, World!"': "چاپ «سلام دنیا!»",
    'Print "Done"': "چاپ «پایان»",
    'Print "Even"': "چاپ «زوج»",
    'Print "Odd"': "چاپ «فرد»",
    '"Even"': "«زوج»",
    '"Odd"': "«فرد»",
    'Print "Positive"': "چاپ «مثبت»",
    '"Positive"': "«مثبت»",
    'Print "Negative"': "چاپ «منفی»",
    '"Negative"': "«منفی»",
    'Print "Zero"': "چاپ «صفر»",
    '"Zero"': "«صفر»",
    'Print "Leap Year"': "چاپ «سال کبیسه»",
    '"Leap Year"': "«سال کبیسه»",
    'Print "Not Leap"': "چاپ «عادی»",
    '"Not Leap"': "«عادی»",
    'Print "Pass"': "چاپ «قبول»",
    'Print "Fail"': "چاپ «مردود»",
    'Print "Divisible"': "چاپ «بخش‌پذیر»",
    '"Divisible"': "«بخش‌پذیر»",
    'Print "Not Divisible"': "چاپ «بخش‌ناپذیر»",
    '"Not Divisible"': "«بخش‌ناپذیر»",
    "Print result": "نتیجه را چاپ کن",
    "Swap out-of-order pairs": "جابه‌جایی عناصر نامرتب",
    "Update low or high": "به‌روزرسانی low یا high",
    "Print mid or -1": "چاپ mid یا -1",
  };
  if (exactMap[text]) return exactMap[text];

  const readMatch = text.match(/^Read\s+(.+)$/);
  if (readMatch) return `${readMatch[1]} را ${PERSIAN_ALGO_TERMS.Read}`;

  const printMatch = text.match(/^Print\s+(.+)$/);
  if (printMatch) return `${printMatch[1]} را ${PERSIAN_ALGO_TERMS.Print}`;

  const whileMatch = text.match(/^While\s+(.+)$/);
  if (whileMatch) return `${PERSIAN_ALGO_TERMS.While} ${whileMatch[1]}`;

  const ifMatch = text.match(/^If\s+(.+)$/);
  if (ifMatch) return `${PERSIAN_ALGO_TERMS.If} ${ifMatch[1]}`;

  const elseIfMatch = text.match(/^Else if\s+(.+)$/);
  if (elseIfMatch) return `وگرنه ${PERSIAN_ALGO_TERMS.If} ${elseIfMatch[1]}`;

  const forMatch = text.match(/^For\s+(.+)$/);
  if (forMatch) return `${PERSIAN_ALGO_TERMS.For} ${forMatch[1]}`;

  const swapMatch = text.match(/^Swap\s+(.+)$/);
  if (swapMatch) return `جابه‌جایی ${swapMatch[1]}`;

  return text;
}

export function instantiateTemplate(
  template: AlgorithmTemplate,
  locale: "en" | "fa",
): AlgorithmDocument {
  const idMap = new Map<string, string>();
  const nodes: FlowNode[] = template.nodes.map((n) => {
    const nid = createId("node");
    idMap.set(n.id, nid);
    return {
      id: nid,
      type: n.type,
      text: localizeTemplateText(n.text, locale),
      x: n.x,
      y: n.y,
    };
  });
  const edges: FlowEdge[] = template.edges.map((e) => ({
    id: createId("edge"),
    from: idMap.get(e.from) ?? e.from,
    to: idMap.get(e.to) ?? e.to,
    label: e.label,
  }));
  const steps: AlgorithmStep[] = template.steps.map((s) => ({
    id: createId("step"),
    type: s.type,
    text: localizeTemplateText(s.text, locale),
  }));

  return {
    id: createId("doc"),
    title: template.title[locale],
    description: template.description[locale],
    steps,
    nodes,
    edges,
    updatedAt: Date.now(),
  };
}
