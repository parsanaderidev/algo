import { describe, expect, it } from "vitest";
import { DICTIONARIES, localizeEdgeLabel, toPersianDigits } from "@/lib/i18n";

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
});
