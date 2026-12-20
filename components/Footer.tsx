import { ArrowUpRight } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-default)] bg-[var(--bg-page)]">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6">
        <p>Built with care for students and developers.</p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={SITE_CONFIG.author.url}
            target="_blank"
            rel="noreferrer noopener"
            className="group inline-flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] py-1 pe-2.5 ps-1 text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SITE_CONFIG.author.avatar}
              alt={SITE_CONFIG.author.name}
              width={20}
              height={20}
              className="h-6 w-6 rounded-md object-cover ring-1 ring-[var(--border-default)]"
            />
            <span>
              <span className="text-[var(--text-muted)]">Created by </span>
              <span className="font-medium text-[var(--text-primary)]">
                {SITE_CONFIG.author.name}
              </span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              strokeWidth={1.75}
              className="h-3 w-3 text-[var(--text-muted)] transition-transform group-hover:text-[var(--text-primary)]"
            />
          </a>

          <span aria-hidden="true" className="text-[var(--border-hover)]">
            ·
          </span>

          <a
            href={SITE_CONFIG.githubUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
