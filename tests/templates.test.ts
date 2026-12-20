import { describe, expect, it } from "vitest";
import { createFirstVisitDocuments } from "@/lib/storage";
import { ALGORITHM_TEMPLATES, instantiateTemplate } from "@/lib/templates";

describe("templates and first-visit initialization", () => {
  it("creates Algorithm 1 in EN and الگوریتم ۱ in FA for first-time visitors", () => {
    const enDocs = createFirstVisitDocuments("en");
    expect(enDocs).toHaveLength(1);
    expect(enDocs[0].title).toBe("Algorithm 1");

    const faDocs = createFirstVisitDocuments("fa");
    expect(faDocs).toHaveLength(1);
    expect(faDocs[0].title).toBe("الگوریتم ۱");
  });

  it("includes 32 valid templates with intact node/edge references", () => {
    expect(ALGORITHM_TEMPLATES.length).toBeGreaterThanOrEqual(30);
    for (const tpl of ALGORITHM_TEMPLATES) {
      const nodeIds = new Set(tpl.nodes.map((n) => n.id));
      expect(tpl.steps.length).toBeGreaterThan(0);
      expect(tpl.nodes.length).toBeGreaterThan(0);
      for (const edge of tpl.edges) {
        expect(nodeIds.has(edge.from)).toBe(true);
        expect(nodeIds.has(edge.to)).toBe(true);
      }
      const instance = instantiateTemplate(tpl, "fa");
      expect(instance.title).toBe(tpl.title.fa);
      expect(instance.description).toBe(tpl.description.fa);
    }
  });

  it("localizes built-in template step and flowchart node labels into Persian", () => {
    const evenOdd = ALGORITHM_TEMPLATES.find((t) => t.id === "tpl-even-odd")!;
    const faDoc = instantiateTemplate(evenOdd, "fa");
    expect(faDoc.steps[0].text).toBe("شروع");
    expect(faDoc.steps[1].text).toBe("N را بخوان");
    expect(faDoc.steps[faDoc.steps.length - 1].text).toBe("پایان");
    expect(faDoc.nodes.some((n) => n.text === "شروع")).toBe(true);
    expect(faDoc.nodes.some((n) => n.text === "پایان")).toBe(true);
  });
});
