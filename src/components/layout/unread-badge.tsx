"use client";

import { useEffect, useState } from "react";
import { usePathname } from "@/i18n/navigation";

const EVERY = 60_000;

/** Nombre de nouveautés : relu à chaque changement de page, puis chaque minute si l'onglet est visible. */
export function UnreadBadge({ initial, label }: { initial: number; label: string }) {
  const pathname = usePathname();
  const [state, setState] = useState({ initial, count: initial });
  if (state.initial !== initial) setState({ initial, count: initial });

  useEffect(() => {
    const read = async () => {
      if (document.hidden) return;
      const response = await fetch("/api/unread").catch(() => null);
      if (!response?.ok) return;
      const count: number = await response.json();
      setState((previous) => ({ ...previous, count }));
    };
    const first = setTimeout(read, 1500);
    const timer = setInterval(read, EVERY);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [pathname]);

  if (state.count === 0) return null;
  return (
    <span className="absolute -top-0.5 -right-0.5 min-w-6 bg-chat-fill px-1 text-center text-sm font-extrabold text-chat-ink">
      <span aria-hidden="true">{state.count > 99 ? "99+" : state.count}</span>
      <span className="sr-only">{label.replace("#", String(state.count))}</span>
    </span>
  );
}
