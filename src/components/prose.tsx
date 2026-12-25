import type { ReactNode } from "react";

export const Prose = ({ children, lang }: { children: ReactNode; lang?: string }) => (
  <div lang={lang} className="prose prose-lg max-w-none text-ink [--tw-prose-body:var(--color-ink)] [--tw-prose-bold:var(--color-ink)] [--tw-prose-bullets:var(--color-muted)] [--tw-prose-code:var(--color-ink)] [--tw-prose-counters:var(--color-muted)] [--tw-prose-headings:var(--color-ink)] [--tw-prose-links:var(--color-ink)] [--tw-prose-quotes:var(--color-ink)]">
    {children}
  </div>
);
