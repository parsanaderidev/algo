import type { FlowNodeType, StepType } from "@/types/algo";

export type Locale = "en" | "fa";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatNumber(value: number | string, locale: Locale): string {
  return locale === "fa" ? toPersianDigits(value) : String(value);
}

export interface SelectOptionGroup {
  label: string;
}

export interface Dictionary {
  brandName: string;
  headline: string;
  subtitle: string;
  githubLabel: string;
  githubAriaLabel: string;
  languageButtonLabel: string;
  switchLanguageLabel: string;
  toggleThemeLight: string;
  toggleThemeDark: string;
  toggleTheme: string;
  footerAudience: string;
  createdBy: string;
  authorName: string;
  // Mode switcher
  editorModeAria: string;
  modeAlgorithm: string;
  modeFlowchart: string;
  // Document bar
  savedAlgorithmsAria: string;
  algorithmTitleAria: string;
  renameAlgorithm: string;
  renameTooltip: string;
  saveTitle: string;
  cancelRename: string;
  newAlgorithm: string;
  deleteAlgorithm: string;
  cannotDeleteOnly: string;
  defaultUntitled: (n: number) => string;
  // Algorithm editor
  algorithmEditorAria: string;
  stepCount: (count: number) => string;
  undo: string;
  redo: string;
  copy: string;
  copied: string;
  buildFlowchart: string;
  filterStepsPlaceholder: string;
  clearFilter: string;
  noMatchingSteps: string;
  emptyStepsTitle: string;
  addStartStep: string;
  addLabel: string;
  stepTypeAria: (n: number) => string;
  stepTextAria: (n: number) => string;
  insertBelowAria: (n: number) => string;
  insertBelowTitle: string;
  moveUpAria: (n: number) => string;
  moveUpTitle: string;
  moveDownAria: (n: number) => string;
  moveDownTitle: string;
  deleteStepAria: (n: number) => string;
  deleteStepTitle: string;
  editorHint: string;
  // Flowchart editor
  flowchartAria: string;
  zoomOut: string;
  zoomIn: string;
  fitView: string;
  exportSvg: string;
  emptyCanvasHint: string;
  inspectorIdle: string;
  arrowLabelHeading: string;
  arrowLabelNone: string;
  arrowLabelYes: string;
  arrowLabelNo: string;
  arrowLabelPlaceholder: string;
  arrowLabelAria: string;
  deleteArrow: string;
  shapeTypeAria: string;
  shapeTextAria: string;
  shapeTextPlaceholder: string;
  connect: string;
  clickTarget: string;
  deleteNodeAria: string;
  deleteNodeTitle: string;
  legendStartEnd: string;
  legendIO: string;
  legendProcess: string;
  legendDecision: string;
  nodeAria: (typeLabel: string, text: string) => string;
  addNodeTitle: (label: string, shapeName: string) => string;
  // Examples
  examplesLabel: string;
  exampleTitles: Record<string, string>;
  // Step types & groups
  stepGroups: {
    control: string;
    io: string;
    logic: string;
  };
  stepTypes: Record<
    StepType,
    { label: string; shortLabel: string; placeholder: string }
  >;
  // Flowchart node types
  flowNodeTypes: Record<
    FlowNodeType,
    { label: string; shortLabel: string; shapeName: string; defaultText: string }
  >;
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    brandName: "Algo",
    headline: "Write algorithms and flowcharts.",
    subtitle: "A minimal workspace for pseudocode steps and standard flowcharts.",
    githubLabel: "GitHub",
    githubAriaLabel: "View Algo on GitHub",
    languageButtonLabel: "Persian",
    switchLanguageLabel: "Switch to Persian",
    toggleThemeLight: "Switch to light theme",
    toggleThemeDark: "Switch to dark theme",
    toggleTheme: "Toggle theme",
    footerAudience: "Built with care for students and developers.",
    createdBy: "Created by",
    authorName: "Parsa Naderi",
    editorModeAria: "Editor mode",
    modeAlgorithm: "Algorithm",
    modeFlowchart: "Flowchart",
    savedAlgorithmsAria: "Saved algorithms",
    algorithmTitleAria: "Algorithm title",
    renameAlgorithm: "Rename algorithm",
    renameTooltip: "Rename",
    saveTitle: "Save title",
    cancelRename: "Cancel rename",
    newAlgorithm: "New",
    deleteAlgorithm: "Delete algorithm",
    cannotDeleteOnly: "Cannot delete the only algorithm",
    defaultUntitled: (n) => `Algorithm ${n}`,
    algorithmEditorAria: "Text-based algorithm editor",
    stepCount: (count) => `${count} ${count === 1 ? "step" : "steps"}`,
    undo: "Undo",
    redo: "Redo",
    copy: "Copy",
    copied: "Copied",
    buildFlowchart: "Build flowchart",
    filterStepsPlaceholder: "Filter steps...",
    clearFilter: "Clear filter",
    noMatchingSteps: "No steps match your filter.",
    emptyStepsTitle: "No steps yet. Start building your algorithm below.",
    addStartStep: "Add Start step",
    addLabel: "Add:",
    stepTypeAria: (n) => `Step ${n} type`,
    stepTextAria: (n) => `Step ${n} instruction`,
    insertBelowAria: (n) => `Insert step after step ${n}`,
    insertBelowTitle: "Insert step below",
    moveUpAria: (n) => `Move step ${n} up`,
    moveUpTitle: "Move up (Alt+↑)",
    moveDownAria: (n) => `Move step ${n} down`,
    moveDownTitle: "Move down (Alt+↓)",
    deleteStepAria: (n) => `Delete step ${n}`,
    deleteStepTitle: "Delete step",
    editorHint: "Press Enter to insert below · Alt+↑/↓ to reorder · Ctrl+Z to undo",
    flowchartAria: "Visual flowchart builder",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    fitView: "Fit flowchart to view",
    exportSvg: "SVG",
    emptyCanvasHint: "Add a shape above to begin your flowchart.",
    inspectorIdle:
      "Select a shape to edit, double-click to rename, drag to move, or use a port to connect arrows.",
    arrowLabelHeading: "Arrow label:",
    arrowLabelNone: "None",
    arrowLabelYes: "Yes",
    arrowLabelNo: "No",
    arrowLabelPlaceholder: "Custom label",
    arrowLabelAria: "Arrow label",
    deleteArrow: "Delete arrow",
    shapeTypeAria: "Shape type",
    shapeTextAria: "Shape text",
    shapeTextPlaceholder: "Node text...",
    connect: "Connect",
    clickTarget: "Click target…",
    deleteNodeAria: "Delete selected node",
    deleteNodeTitle: "Delete node",
    legendStartEnd: "Start / End",
    legendIO: "Input / Output",
    legendProcess: "Process",
    legendDecision: "Decision",
    nodeAria: (typeLabel, text) => `${typeLabel} node: ${text}`,
    addNodeTitle: (label, shapeName) => `Add ${label} (${shapeName})`,
    examplesLabel: "Examples:",
    exampleTitles: {
      "example-even-odd": "Even or Odd",
      "example-sum-n": "Sum 1 to N",
      "example-max-two": "Max of Two",
    },
    stepGroups: {
      control: "Boundary",
      io: "Input / Output",
      logic: "Logic & Flow",
    },
    stepTypes: {
      start: { label: "Start", shortLabel: "Start", placeholder: "Start" },
      end: { label: "End", shortLabel: "End", placeholder: "End" },
      input: {
        label: "Input",
        shortLabel: "Input",
        placeholder: "Read number N",
      },
      output: {
        label: "Output",
        shortLabel: "Output",
        placeholder: 'Print "Result"',
      },
      process: {
        label: "Process",
        shortLabel: "Process",
        placeholder: "sum = sum + i",
      },
      condition: {
        label: "Condition",
        shortLabel: "If",
        placeholder: "If N mod 2 == 0",
      },
      loop: {
        label: "Loop",
        shortLabel: "Loop",
        placeholder: "While i <= N",
      },
    },
    flowNodeTypes: {
      start: {
        label: "Start",
        shortLabel: "Start",
        shapeName: "Oval",
        defaultText: "Start",
      },
      io: {
        label: "Input / Output",
        shortLabel: "I/O",
        shapeName: "Parallelogram",
        defaultText: "Read N",
      },
      process: {
        label: "Process",
        shortLabel: "Process",
        shapeName: "Rectangle",
        defaultText: "x = x + 1",
      },
      condition: {
        label: "Decision",
        shortLabel: "Decision",
        shapeName: "Diamond",
        defaultText: "N > 0 ?",
      },
      end: {
        label: "End",
        shortLabel: "End",
        shapeName: "Oval",
        defaultText: "End",
      },
    },
  },
  fa: {
    brandName: "الگو",
    headline: "نوشتن الگوریتم و رسم فلوچارت.",
    subtitle: "فضایی ساده و دقیق برای نوشتن شبه‌کد و طراحی فلوچارت‌های استاندارد.",
    githubLabel: "گیت‌هاب",
    githubAriaLabel: "مشاهده الگو در گیت‌هاب",
    languageButtonLabel: "انگلیسی",
    switchLanguageLabel: "تغییر زبان به انگلیسی",
    toggleThemeLight: "حالت روشن",
    toggleThemeDark: "حالت تیره",
    toggleTheme: "تغییر پوسته",
    footerAudience: "ساخته‌شده با دقت برای دانشجویان و برنامه‌نویسان.",
    createdBy: "ساخته‌شده توسط",
    authorName: "پارسا نادری",
    editorModeAria: "حالت ویرایشگر",
    modeAlgorithm: "الگوریتم",
    modeFlowchart: "فلوچارت",
    savedAlgorithmsAria: "الگوریتم‌های ذخیره‌شده",
    algorithmTitleAria: "عنوان الگوریتم",
    renameAlgorithm: "تغییر نام الگوریتم",
    renameTooltip: "تغییر نام",
    saveTitle: "ذخیره عنوان",
    cancelRename: "لغو تغییر نام",
    newAlgorithm: "جدید",
    deleteAlgorithm: "حذف الگوریتم",
    cannotDeleteOnly: "تنها الگوریتم موجود قابل حذف نیست",
    defaultUntitled: (n) => `الگوریتم ${toPersianDigits(n)}`,
    algorithmEditorAria: "ویرایشگر متنی الگوریتم",
    stepCount: (count) => `${toPersianDigits(count)} گام`,
    undo: "واگرد",
    redo: "ازنو",
    copy: "کپی",
    copied: "کپی شد",
    buildFlowchart: "ساخت فلوچارت",
    filterStepsPlaceholder: "جست‌وجو در گام‌ها…",
    clearFilter: "پاک کردن فیلتر",
    noMatchingSteps: "هیچ گامی با عبارت جست‌وجو هم‌خوانی ندارد.",
    emptyStepsTitle: "هنوز گامی اضافه نشده است. از دکمهٔ زیر شروع کنید.",
    addStartStep: "افزودن گام شروع",
    addLabel: "افزودن:",
    stepTypeAria: (n) => `نوع گام ${toPersianDigits(n)}`,
    stepTextAria: (n) => `متن گام ${toPersianDigits(n)}`,
    insertBelowAria: (n) => `درج گام پس از گام ${toPersianDigits(n)}`,
    insertBelowTitle: "درج گام پایین‌تر",
    moveUpAria: (n) => `جابه‌جایی گام ${toPersianDigits(n)} به بالا`,
    moveUpTitle: "انتقال به بالا (Alt+↑)",
    moveDownAria: (n) => `جابه‌جایی گام ${toPersianDigits(n)} به پایین`,
    moveDownTitle: "انتقال به پایین (Alt+↓)",
    deleteStepAria: (n) => `حذف گام ${toPersianDigits(n)}`,
    deleteStepTitle: "حذف گام",
    editorHint:
      "کلید Enter برای درج گام جدید · Alt+↑/↓ برای جابه‌جایی · Ctrl+Z برای واگرد",
    flowchartAria: "ویرایشگر تصویری فلوچارت",
    zoomOut: "کوچک‌نمایی",
    zoomIn: "بزرگ‌نمایی",
    fitView: "جاگذاری در نما",
    exportSvg: "SVG",
    emptyCanvasHint: "برای شروع، یکی از شکل‌های بالا را اضافه کنید.",
    inspectorIdle:
      "برای ویرایش یک شکل را انتخاب کنید، برای تغییر متن دوبار کلیک کنید، بکشید یا با نقاط اتصال فلش رسم کنید.",
    arrowLabelHeading: "برچسب فلش:",
    arrowLabelNone: "بدون برچسب",
    arrowLabelYes: "بله",
    arrowLabelNo: "خیر",
    arrowLabelPlaceholder: "برچسب دلخواه",
    arrowLabelAria: "برچسب فلش",
    deleteArrow: "حذف فلش",
    shapeTypeAria: "نوع شکل",
    shapeTextAria: "متن شکل",
    shapeTextPlaceholder: "متن داخل شکل…",
    connect: "اتصال",
    clickTarget: "هدف را انتخاب کنید…",
    deleteNodeAria: "حذف شکل انتخاب‌شده",
    deleteNodeTitle: "حذف شکل",
    legendStartEnd: "شروع / پایان",
    legendIO: "ورودی / خروجی",
    legendProcess: "پردازش",
    legendDecision: "تصمیم",
    nodeAria: (typeLabel, text) => `شکل ${typeLabel}: ${text}`,
    addNodeTitle: (label, shapeName) => `افزودن ${label} (${shapeName})`,
    examplesLabel: "مثال‌ها:",
    exampleTitles: {
      "example-even-odd": "زوج یا فرد",
      "example-sum-n": "مجموع ۱ تا N",
      "example-max-two": "بیشینهٔ دو عدد",
    },
    stepGroups: {
      control: "آغاز و پایان",
      io: "ورودی و خروجی",
      logic: "منطق و کنترل",
    },
    stepTypes: {
      start: { label: "شروع", shortLabel: "شروع", placeholder: "شروع" },
      end: { label: "پایان", shortLabel: "پایان", placeholder: "پایان" },
      input: {
        label: "ورودی",
        shortLabel: "ورودی",
        placeholder: "عدد N را بخوان",
      },
      output: {
        label: "خروجی",
        shortLabel: "خروجی",
        placeholder: "نتیجه را چاپ کن",
      },
      process: {
        label: "پردازش",
        shortLabel: "پردازش",
        placeholder: "sum = sum + i",
      },
      condition: {
        label: "شرط",
        shortLabel: "شرط",
        placeholder: "اگر باقیماندهٔ N بر ۲ برابر ۰ است",
      },
      loop: {
        label: "حلقه",
        shortLabel: "حلقه",
        placeholder: "تا زمانی که i <= N",
      },
    },
    flowNodeTypes: {
      start: {
        label: "شروع",
        shortLabel: "شروع",
        shapeName: "بیضی",
        defaultText: "شروع",
      },
      io: {
        label: "ورودی / خروجی",
        shortLabel: "ورودی/خروجی",
        shapeName: "متوازی‌الاضلاع",
        defaultText: "خواندن N",
      },
      process: {
        label: "پردازش",
        shortLabel: "پردازش",
        shapeName: "مستطیل",
        defaultText: "x = x + 1",
      },
      condition: {
        label: "تصمیم",
        shortLabel: "تصمیم",
        shapeName: "لوزی",
        defaultText: "N > 0 ؟",
      },
      end: {
        label: "پایان",
        shortLabel: "پایان",
        shapeName: "بیضی",
        defaultText: "پایان",
      },
    },
  },
};

export const PERSIAN_ALGO_TERMS = {
  Start: "شروع",
  End: "پایان",
  Read: "بخوان",
  Print: "چاپ کن",
  Input: "ورودی",
  Output: "خروجی",
  Process: "پردازش",
  Condition: "شرط",
  If: "اگر",
  Else: "در غیر این صورت",
  Otherwise: "در غیر این صورت",
  Yes: "بله",
  No: "خیر",
  While: "تا زمانی که",
  For: "برای",
  True: "درست",
  False: "نادرست",
} as const;

export function containsPersian(text: string): boolean {
  return /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(text);
}

const EXACT_EN_TO_FA: Record<string, string> = {
  Start: PERSIAN_ALGO_TERMS.Start,
  End: PERSIAN_ALGO_TERMS.End,
  Otherwise: PERSIAN_ALGO_TERMS.Otherwise,
  Else: PERSIAN_ALGO_TERMS.Else,
  Yes: PERSIAN_ALGO_TERMS.Yes,
  No: PERSIAN_ALGO_TERMS.No,
  True: PERSIAN_ALGO_TERMS.True,
  False: PERSIAN_ALGO_TERMS.False,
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

const EXACT_FA_TO_EN: Record<string, string> = Object.fromEntries(
  Object.entries(EXACT_EN_TO_FA).map(([en, fa]) => [fa, en]),
);

/**
 * Reversible, idempotent localizer for built-in algorithm steps and flowchart
 * node labels. Translates known phrases and structural patterns between EN and FA
 * while leaving variable names, math expressions, and custom user text intact.
 */
export function localizeAlgoText(text: string, locale: Locale): string {
  const trimmed = text.trim();
  if (!trimmed) return text;

  if (locale === "fa") {
    if (EXACT_EN_TO_FA[trimmed]) return EXACT_EN_TO_FA[trimmed];

    const readMatch = trimmed.match(/^Read\s+(.+)$/i);
    if (readMatch) return `${readMatch[1]} را ${PERSIAN_ALGO_TERMS.Read}`;

    const printMatch = trimmed.match(/^Print\s+(.+)$/i);
    if (printMatch) return `${printMatch[1]} را ${PERSIAN_ALGO_TERMS.Print}`;

    const whileMatch = trimmed.match(/^While\s+(.+)$/i);
    if (whileMatch) return `${PERSIAN_ALGO_TERMS.While} ${whileMatch[1]}`;

    const elseIfMatch = trimmed.match(/^Else\s+if\s+(.+)$/i);
    if (elseIfMatch) return `وگرنه ${PERSIAN_ALGO_TERMS.If} ${elseIfMatch[1]}`;

    const ifMatch = trimmed.match(/^If\s+(.+)$/i);
    if (ifMatch) return `${PERSIAN_ALGO_TERMS.If} ${ifMatch[1]}`;

    const forMatch = trimmed.match(/^For\s+(.+)$/i);
    if (forMatch) return `${PERSIAN_ALGO_TERMS.For} ${forMatch[1]}`;

    const swapMatch = trimmed.match(/^Swap\s+(.+)$/i);
    if (swapMatch) return `جابه‌جایی ${swapMatch[1]}`;

    return text;
  }

  // Reverse direction: FA -> EN
  if (EXACT_FA_TO_EN[trimmed]) return EXACT_FA_TO_EN[trimmed];

  const faReadMatch = trimmed.match(/^(.+)\s+را\s+بخوان$/);
  if (faReadMatch) return `Read ${faReadMatch[1]}`;

  const faPrintMatch = trimmed.match(/^(.+)\s+را\s+چاپ\s+کن$/);
  if (faPrintMatch) return `Print ${faPrintMatch[1]}`;

  const faWhileMatch = trimmed.match(/^تا\s+زمانی\s+که\s+(.+)$/);
  if (faWhileMatch) return `While ${faWhileMatch[1]}`;

  const faElseIfMatch = trimmed.match(/^وگرنه\s+اگر\s+(.+)$/);
  if (faElseIfMatch) return `Else if ${faElseIfMatch[1]}`;

  const faIfMatch = trimmed.match(/^اگر\s+(.+)$/);
  if (faIfMatch) return `If ${faIfMatch[1]}`;

  const faForMatch = trimmed.match(/^(?:برای|به ازای)\s+(.+)$/);
  if (faForMatch) return `For ${faForMatch[1]}`;

  const faSwapMatch = trimmed.match(/^جابه‌جایی\s+(.+)$/);
  if (faSwapMatch) return `Swap ${faSwapMatch[1]}`;

  return text;
}

export function formatBoundaryText(
  _type: StepType | "io",
  text: string,
  locale: Locale,
): string {
  return localizeAlgoText(text, locale);
}

export function localizeEdgeLabel(label: string | undefined, locale: Locale): string {
  if (!label) return "";
  if (locale === "fa") {
    if (label === "Yes") return PERSIAN_ALGO_TERMS.Yes;
    if (label === "No") return PERSIAN_ALGO_TERMS.No;
    if (label === "True") return PERSIAN_ALGO_TERMS.True;
    if (label === "False") return PERSIAN_ALGO_TERMS.False;
  } else {
    if (label === PERSIAN_ALGO_TERMS.Yes) return "Yes";
    if (label === PERSIAN_ALGO_TERMS.No) return "No";
    if (label === PERSIAN_ALGO_TERMS.True) return "True";
    if (label === PERSIAN_ALGO_TERMS.False) return "False";
  }
  return label;
}
