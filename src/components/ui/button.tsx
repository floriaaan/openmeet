import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const TONES = {
  solid: "bg-ink text-page",
  group: "bg-group-fill text-white",
  event: "bg-event-fill text-white",
  chat: "bg-chat-fill text-chat-ink",
  white: "bg-white text-group-ink",
  outline: "border-2 border-current bg-transparent",
  danger: "bg-[#b91c1c] text-white",
};
export type Tone = keyof typeof TONES;

export const buttonClass = (tone: Tone = "solid", className?: string) =>
  cn(
    "inline-flex min-h-12 items-center justify-center gap-2 px-5 text-center font-bold hover:opacity-85 disabled:opacity-60",
    TONES[tone],
    className,
  );

export function Button({ tone, className, type = "button", ...props }: ComponentProps<"button"> & { tone?: Tone }) {
  return <button type={type} className={buttonClass(tone, className)} {...props} />;
}

export function ButtonLink({ tone, className, ...props }: ComponentProps<typeof Link> & { tone?: Tone }) {
  return <Link className={buttonClass(tone, className)} {...props} />;
}

export const linkClass = "inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:opacity-80";
