"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./button";

/** Bouton d'envoi : se bloque pendant l'envoi pour éviter les doubles clics. */
export function SubmitButton({ children, disabled, ...props }: ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" aria-disabled={pending} disabled={disabled || pending} {...props}>
      {children}
    </Button>
  );
}
