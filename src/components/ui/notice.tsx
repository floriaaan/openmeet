import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  info: "bg-panel",
  success: "bg-group-soft text-group-ink",
  warning: "bg-chat-fill text-chat-ink",
  error: "border-2 border-danger text-danger",
};

/** Message annoncé par les lecteurs d'écran : tout de suite pour une erreur, sans couper pour le reste. */
export function Notice({
  tone = "info",
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("p-4 font-semibold", TONES[tone], className)}>
      {children}
    </div>
  );
}
