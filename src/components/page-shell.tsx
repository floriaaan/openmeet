import type { ReactNode } from "react";

export function PageShell({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      {children}
    </main>
  );
}
