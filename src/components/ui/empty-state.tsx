import type { ReactNode } from "react";

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 bg-panel p-6 md:p-10">
      <p className="title-3">{title}</p>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}
