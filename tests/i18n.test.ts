import { describe, expect, it } from "vitest";
import { buildStyledExportSvg, splitByScript } from "@/lib/flowchart-export";
import {
  DICTIONARIES,
  containsPersian,
  formatBoundaryText,
  localizeAlgoText,
  localizeEdgeLabel,
  toPersianDigits,
} from "@/lib/i18n";

describe("i18n", () => {
  it("converts ASCII digits to Persian numerals", () => {
    expect(toPersianDigits("Step 12 of 30")).toBe("Step ۱۲ of ۳۰");
  });

  it("localizes standard Yes/No arrow labels both ways", () => {
    expect(localizeEdgeLabel("Yes", "fa")).toBe("بله");
    expect(localizeEdgeLabel("No", "fa")).toBe("خیر");
    expect(localizeEdgeLabel("بله", "en")).toBe("Yes");
    expect(localizeEdgeLabel("خیر", "en")).toBe("No");
  });

  it("keeps EN and FA step and flowchart dictionaries complete", () => {
    expect(Object.keys(DICTIONARIES.en.stepTypes).sort()).toEqual(
      Object.keys(DICTIONARIES.fa.stepTypes).sort(),
    );
    expect(Object.keys(DICTIONARIES.en.flowNodeTypes).sort()).toEqual(
      Object.keys(DICTIONARIES.fa.flowNodeTypes).sort(),
    );
    expect(DICTIONARIES.fa.brandName).toBe("الگو");
    expect(DICTIONARIES.en.brandName).toBe("Algo");
  });

  it("reversibly localizes built-in algorithm instructions while preserving variables", () => {
    expect(localizeAlgoText("Start", "fa")).toBe("شروع");
    expect(localizeAlgoText("End", "fa")).toBe("پایان");
    expect(localizeAlgoText("Read N", "fa")).toBe("N را بخوان");
    expect(localizeAlgoText("Print sum", "fa")).toBe("sum را چاپ کن");
    expect(localizeAlgoText("If N mod 2 == 0", "fa")).toBe("اگر N mod 2 == 0");
    expect(localizeAlgoText("While i <= N", "fa")).toBe("تا زمانی که i <= N");
    expect(localizeAlgoText("Otherwise", "fa")).toBe("در غیر این صورت");

    // Reverse back to EN
    expect(localizeAlgoText("شروع", "en")).toBe("Start");
    expect(localizeAlgoText("پایان", "en")).toBe("End");
    expect(localizeAlgoText("N را بخوان", "en")).toBe("Read N");
    expect(localizeAlgoText("sum را چاپ کن", "en")).toBe("Print sum");
    expect(localizeAlgoText("اگر N mod 2 == 0", "en")).toBe("If N mod 2 == 0");
    expect(localizeAlgoText("تا زمانی که i <= N", "en")).toBe("While i <= N");

    // Idempotent & preserves arbitrary custom user text
    expect(localizeAlgoText("N را بخوان", "fa")).toBe("N را بخوان");
    expect(localizeAlgoText("Read N", "en")).toBe("Read N");
    expect(formatBoundaryText("start", "Begin program", "fa")).toBe("Begin program");
  });

  it("detects Persian script and splits mixed-script runs cleanly", () => {
    expect(containsPersian("شروع")).toBe(true);
    expect(containsPersian("Start")).toBe(false);
    const runs = splitByScript("عدد N را بخوان");
    expect(runs.some((r) => r.isPersian)).toBe(true);
    expect(runs.some((r) => !r.isPersian && r.text.includes("N"))).toBe(true);
  });

  it("builds Persian RTL export SVG with per-script fonts and clipped footer", () => {
    const { svg } = buildStyledExportSvg({
      title: "بررسی زوج یا فرد",
      description: "تست خروجی فارسی",
      locale: "fa",
      nodes: [
        { id: "n1", type: "start", text: "Start", x: 360, y: 60 },
        { id: "n2", type: "io", text: "Read N", x: 360, y: 155 },
        { id: "n3", type: "end", text: "End", x: 360, y: 250 },
      ],
      edges: [
        { id: "e1", from: "n1", to: "n2" },
        { id: "e2", from: "n2", to: "n3" },
      ],
    });
    expect(svg).toContain('direction="rtl"');
    expect(svg).toContain('text-anchor="start"');
    expect(svg).not.toContain('text-anchor="end"');
    expect(svg).toContain("Peyda");
    expect(svg).toContain("Plus Jakarta Sans");
    expect(svg).toContain('clip-path="url(#footer-clip)"');
    expect(svg).toContain("ساخته‌شده با الگو");
    expect(svg).toContain("شروع");
    expect(svg).toContain("پایان");
  });
});
