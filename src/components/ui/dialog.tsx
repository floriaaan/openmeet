"use client";

import { useRef, type ReactNode } from "react";
import { Button, type Tone } from "./button";

/** Fenêtre native : le clavier et les lecteurs d'écran y restent, Échap la ferme. */
export function Dialog({
  trigger, triggerTone = "outline", triggerClassName, title, close, children,
}: {
  trigger: ReactNode;
  triggerTone?: Tone;
  triggerClassName?: string;
  title: string;
  close: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button tone={triggerTone} className={triggerClassName} onClick={() => ref.current?.showModal()}>
        {trigger}
      </Button>
      <dialog ref={ref} aria-label={title} className="w-[min(34rem,calc(100vw-2rem))] border-2 border-ink bg-page p-6 text-ink">
        <h2 className="title-3">{title}</h2>
        <div className="mt-3 flex flex-col gap-5">{children}</div>
        <Button tone="outline" className="mt-3 w-full" onClick={() => ref.current?.close()}>
          {close}
        </Button>
      </dialog>
    </>
  );
}
