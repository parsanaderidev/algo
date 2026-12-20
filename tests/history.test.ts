import { describe, expect, it } from "vitest";
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from "@/lib/history";

describe("history stack", () => {
  it("supports push, undo, and redo cleanly", () => {
    let stack = createHistory("v1");
    expect(canUndo(stack)).toBe(false);
    expect(canRedo(stack)).toBe(false);

    stack = pushHistory(stack, "v2");
    stack = pushHistory(stack, "v3");
    expect(stack.present).toBe("v3");
    expect(canUndo(stack)).toBe(true);
    expect(canRedo(stack)).toBe(false);

    stack = undoHistory(stack);
    expect(stack.present).toBe("v2");
    expect(canRedo(stack)).toBe(true);

    stack = redoHistory(stack);
    expect(stack.present).toBe("v3");
    expect(canRedo(stack)).toBe(false);
  });

  it("clears redo branch when pushing a new change after undo", () => {
    let stack = createHistory(1);
    stack = pushHistory(stack, 2);
    stack = undoHistory(stack);
    stack = pushHistory(stack, 3);
    expect(stack.present).toBe(3);
    expect(canRedo(stack)).toBe(false);
  });
});
