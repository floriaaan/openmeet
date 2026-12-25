import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Page simple : un titre, puis le contenu. « narrow » pour les textes et les formulaires. */
export function PageShell({
  title,
  intro,
  narrow = false,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  narrow?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="page-width py-8 md:py-12">
      <div className={cn(narrow && "mx-auto max-w-2xl")}>
        <h1 className="title-1">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-xl">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
