"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFieldChecked, useFieldState } from "./action-form";

const controlClass =
  "w-full border-2 border-field bg-page px-3.5 py-2.5 text-lg text-ink placeholder:text-muted aria-invalid:border-danger";

type Common = { label: ReactNode; hint?: ReactNode; className?: string };

function Frame({
  id,
  label,
  hint,
  error,
  className,
  children,
}: Common & { id: string; error?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, hint: ReactNode, error?: string) => ({
  "aria-describedby": cn(hint ? `${id}-hint` : false, error ? `${id}-error` : false) || undefined,
  "aria-invalid": error ? true : undefined,
});

export function TextField({ label, hint, className, defaultValue, ...props }: Common & ComponentProps<"input">) {
  const id = useId();
  const { error, value } = useFieldState(props.name, defaultValue);
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <input id={id} className={cn(controlClass, "min-h-12")} {...describe(id, hint, error)} defaultValue={value} {...props} />
    </Frame>
  );
}

export function TextArea({ label, hint, className, defaultValue, ...props }: Common & ComponentProps<"textarea">) {
  const id = useId();
  const { error, value } = useFieldState(props.name, defaultValue);
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <textarea id={id} rows={6} className={controlClass} {...describe(id, hint, error)} defaultValue={value} {...props} />
    </Frame>
  );
}

export function SelectField({ label, hint, className, defaultValue, ...props }: Common & ComponentProps<"select">) {
  const id = useId();
  const { error, value } = useFieldState(props.name, defaultValue);
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <select key={String(value)} id={id} className={cn(controlClass, "min-h-12")} {...describe(id, hint, error)} defaultValue={value} {...props} />
    </Frame>
  );
}

export function CheckField({ label, hint, className, defaultChecked, ...props }: Common & ComponentProps<"input">) {
  const id = useId();
  const checked = useFieldChecked(props.name, defaultChecked);
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input id={id} type="checkbox" className="mt-0.5 size-6 shrink-0 accent-ink" {...describe(id, hint)} defaultChecked={checked} {...props} />
      <div>
        <label htmlFor={id} className="font-bold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
