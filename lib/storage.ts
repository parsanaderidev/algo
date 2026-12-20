import type { AlgorithmDocument } from "@/types/algo";

export const STORAGE_KEY = "algo-documents-v1";
export const ACTIVE_DOC_KEY = "algo-active-doc-v1";
export const ACTIVE_MODE_KEY = "algo-active-mode-v1";

export type EditorMode = "algorithm" | "flowchart";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDocument(value: unknown): value is AlgorithmDocument {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    Array.isArray(value.steps) &&
    Array.isArray(value.nodes) &&
    Array.isArray(value.edges) &&
    typeof value.updatedAt === "number"
  );
}

function getPreferredFirstLocale(): "en" | "fa" {
  if (typeof window === "undefined") return "en";
  try {
    return localStorage.getItem("algo-lang") === "fa" ? "fa" : "en";
  } catch {
    return "en";
  }
}

/**
 * Creates a clean initial workspace for first-time visitors:
 * "Algorithm 1" (EN) or "الگوریتم ۱" (FA).
 * Uses deterministic IDs so SSR HTML and client hydration always match 100%.
 */
export function createFirstVisitDocuments(locale: "en" | "fa" = "en"): AlgorithmDocument[] {
  const title = locale === "fa" ? "الگوریتم ۱" : "Algorithm 1";
  const isFa = locale === "fa";
  return [
    {
      id: "initial-algorithm-1",
      title,
      steps: [
        { id: "init-step-start", type: "start", text: isFa ? "شروع" : "Start" },
        { id: "init-step-end", type: "end", text: isFa ? "پایان" : "End" },
      ],
      nodes: [
        {
          id: "init-node-start",
          type: "start",
          text: isFa ? "شروع" : "Start",
          x: 360,
          y: 120,
        },
        {
          id: "init-node-end",
          type: "end",
          text: isFa ? "پایان" : "End",
          x: 360,
          y: 260,
        },
      ],
      edges: [
        { id: "init-edge-1", from: "init-node-start", to: "init-node-end" },
      ],
      updatedAt: 0,
    },
  ];
}

export function getInitialDocuments(): AlgorithmDocument[] {
  return createFirstVisitDocuments("en");
}

export function loadDocuments(): AlgorithmDocument[] {
  if (typeof window === "undefined") {
    return getInitialDocuments();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createFirstVisitDocuments(getPreferredFirstLocale());
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createFirstVisitDocuments(getPreferredFirstLocale());
    }
    // Preserve existing user documents safely without overwriting
    const valid = parsed.filter(isValidDocument);
    return valid.length > 0
      ? valid
      : createFirstVisitDocuments(getPreferredFirstLocale());
  } catch {
    return createFirstVisitDocuments(getPreferredFirstLocale());
  }
}

export function saveDocuments(documents: AlgorithmDocument[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
  } catch {
    // ignore quota / storage errors
  }
}

export function loadActiveDocumentId(documents: AlgorithmDocument[]): string {
  if (typeof window === "undefined") {
    return documents[0]?.id ?? "";
  }
  try {
    const saved = localStorage.getItem(ACTIVE_DOC_KEY);
    if (saved && documents.some((doc) => doc.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return documents[0]?.id ?? "";
}

export function saveActiveDocumentId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACTIVE_DOC_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export interface WorkspaceState {
  documents: AlgorithmDocument[];
  activeId: string;
  activeMode: EditorMode;
}

export function loadActiveMode(): EditorMode {
  if (typeof window === "undefined") return "algorithm";
  try {
    return localStorage.getItem(ACTIVE_MODE_KEY) === "flowchart"
      ? "flowchart"
      : "algorithm";
  } catch {
    return "algorithm";
  }
}

export function saveActiveMode(mode: EditorMode): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACTIVE_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

const DEFAULT_SNAPSHOT: WorkspaceState = (() => {
  const documents = getInitialDocuments();
  return {
    documents,
    activeId: documents[0]?.id ?? "",
    activeMode: "algorithm",
  };
})();

let cachedSnapshot: WorkspaceState | null = null;
const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

export function getWorkspaceSnapshot(): WorkspaceState {
  if (typeof window === "undefined") {
    return DEFAULT_SNAPSHOT;
  }
  if (!cachedSnapshot) {
    const documents = loadDocuments();
    cachedSnapshot = {
      documents,
      activeId: loadActiveDocumentId(documents),
      activeMode: loadActiveMode(),
    };
  }
  return cachedSnapshot;
}

export function getWorkspaceServerSnapshot(): WorkspaceState {
  return DEFAULT_SNAPSHOT;
}

export function subscribeWorkspace(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === STORAGE_KEY ||
      event.key === ACTIVE_DOC_KEY ||
      event.key === ACTIVE_MODE_KEY
    ) {
      cachedSnapshot = null;
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateWorkspace(
  updater: (prev: WorkspaceState) => WorkspaceState,
): void {
  const current = getWorkspaceSnapshot();
  const next = updater(current);
  cachedSnapshot = next;
  saveDocuments(next.documents);
  saveActiveDocumentId(next.activeId);
  saveActiveMode(next.activeMode);
  emitChange();
}
