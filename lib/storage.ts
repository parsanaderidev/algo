import { STARTER_ALGORITHMS } from "@/lib/examples";
import type { AlgorithmDocument } from "@/types/algo";

export const STORAGE_KEY = "algo-documents-v1";
export const ACTIVE_DOC_KEY = "algo-active-doc-v1";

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

export function getInitialDocuments(): AlgorithmDocument[] {
  const now = Date.now();
  return STARTER_ALGORITHMS.map((item, idx) => ({
    id: item.id,
    title: item.title,
    steps: item.steps.map((s) => ({ ...s })),
    nodes: item.nodes.map((n) => ({ ...n })),
    edges: item.edges.map((e) => ({ ...e })),
    updatedAt: now - idx * 1000,
  }));
}

export function loadDocuments(): AlgorithmDocument[] {
  if (typeof window === "undefined") {
    return getInitialDocuments();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialDocuments();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getInitialDocuments();
    const valid = parsed.filter(isValidDocument);
    return valid.length > 0 ? valid : getInitialDocuments();
  } catch {
    return getInitialDocuments();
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

export interface WorkspaceState {
  documents: AlgorithmDocument[];
  activeId: string;
}

const DEFAULT_SNAPSHOT: WorkspaceState = (() => {
  const documents = getInitialDocuments();
  return { documents, activeId: documents[0]?.id ?? "" };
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
    if (event.key === STORAGE_KEY || event.key === ACTIVE_DOC_KEY) {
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
  emitChange();
}

export function saveActiveDocumentId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACTIVE_DOC_KEY, id);
  } catch {
    // ignore storage errors
  }
}
