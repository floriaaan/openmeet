"use client";

import { createContext, useActionState, useContext, type ReactNode } from "react";
import type { FormState } from "@/lib/form";
import { Notice } from "./notice";

const FormContext = createContext<FormState>({});

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

/** Formulaire relié à une action du serveur : affiche son message et garde la saisie en cas d'erreur. */
export function ActionForm({ action, className, children }: { action: FormAction; className?: string; children: ReactNode }) {
  const [state, submit] = useActionState(action, {});
  return (
    <FormContext value={state}>
      <form action={submit} className={className} noValidate>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice tone="success">{state.ok}</Notice>}
        {children}
      </form>
    </FormContext>
  );
}

/** Erreur et valeur à réafficher pour un champ, après un envoi refusé. */
export function useFieldState(name: string | undefined, initial: string | number | readonly string[] | undefined) {
  const state = useContext(FormContext);
  const saved = name ? state.values?.[name] : undefined;
  return { error: name ? state.fields?.[name] : undefined, value: saved ?? initial };
}

/** Une case non cochée n'est pas envoyée : son absence dans la saisie veut dire « décochée ». */
export function useFieldChecked(name: string | undefined, initial: boolean | undefined) {
  const { values } = useContext(FormContext);
  return name && values ? values[name] === "on" : initial;
}
