"use client";

import { useState } from "react";
import { Check, FilePlus2, Pencil, Trash2, X } from "lucide-react";
import type { AlgorithmDocument } from "@/types/algo";

interface DocumentBarProps {
  documents: AlgorithmDocument[];
  activeDoc: AlgorithmDocument;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export function DocumentBar({
  documents,
  activeDoc,
  onSelect,
  onCreate,
  onRename,
  onDelete,
}: DocumentBarProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(activeDoc.title);

  const startRename = () => {
    setDraftTitle(activeDoc.title);
    setIsRenaming(true);
  };

  const commitRename = () => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRename(activeDoc.id, trimmed);
    }
    setIsRenaming(false);
  };

  const cancelRename = () => {
    setDraftTitle(activeDoc.title);
    setIsRenaming(false);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {isRenaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitRename();
            }}
            className="flex min-w-0 flex-1 items-center gap-1.5 sm:max-w-xs"
          >
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") cancelRename();
              }}
              aria-label="Algorithm title"
              autoFocus
              className="h-7 min-w-0 flex-1 rounded-md border border-[var(--accent)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] focus-visible:outline-none"
            />
            <button
              type="submit"
              aria-label="Save title"
              title="Save title"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--success)] transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={cancelRename}
              aria-label="Cancel rename"
              title="Cancel"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <>
            <label htmlFor="algo-doc-select" className="sr-only">
              Saved algorithms
            </label>
            <select
              id="algo-doc-select"
              value={activeDoc.id}
              onChange={(e) => onSelect(e.target.value)}
              className="h-7 min-w-0 max-w-[14rem] rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] focus-visible:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={startRename}
              aria-label="Rename algorithm"
              title="Rename"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[var(--text-muted)] transition-colors hover:border-[var(--border-default)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>New</span>
        </button>

        <button
          type="button"
          onClick={() => onDelete(activeDoc.id)}
          disabled={documents.length <= 1}
          aria-label="Delete algorithm"
          title={
            documents.length <= 1
              ? "Cannot delete the only algorithm"
              : "Delete algorithm"
          }
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
