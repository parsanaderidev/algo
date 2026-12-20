"use client";

import { useMemo, useState } from "react";
import { Check, FilePlus2, Pencil, Trash2, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { CustomSelect } from "@/components/ui/CustomSelect";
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
  const { t } = useLanguage();
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(activeDoc.title);

  const options = useMemo(
    () =>
      documents.map((doc) => ({
        value: doc.id,
        label: doc.title,
      })),
    [documents],
  );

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
    <div className="flex h-9.5 min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-1">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {isRenaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitRename();
            }}
            className="flex min-w-0 flex-1 items-center gap-1"
          >
            <input
              type="text"
              dir="auto"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") cancelRename();
              }}
              aria-label={t.algorithmTitleAria}
              autoFocus
              className="h-7 min-w-0 flex-1 rounded-md border border-[var(--accent)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] focus-visible:outline-none"
            />
            <button
              type="submit"
              aria-label={t.saveTitle}
              title={t.saveTitle}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--success)] transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={cancelRename}
              aria-label={t.cancelRename}
              title={t.cancelRename}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <CustomSelect
                value={activeDoc.id}
                options={options}
                onChange={onSelect}
                ariaLabel={t.savedAlgorithmsAria}
                triggerClassName="w-full border-[var(--border-default)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)]"
              />
            </div>
            <button
              type="button"
              onClick={startRename}
              aria-label={t.renameAlgorithm}
              title={t.renameTooltip}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-[var(--text-muted)] transition-colors hover:border-[var(--border-default)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">{t.newAlgorithm}</span>
        </button>

        <button
          type="button"
          onClick={() => onDelete(activeDoc.id)}
          disabled={documents.length <= 1}
          aria-label={t.deleteAlgorithm}
          title={
            documents.length <= 1 ? t.cannotDeleteOnly : t.deleteAlgorithm
          }
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--danger-subtle)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
