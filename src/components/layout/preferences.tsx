"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { applyTheme, type Theme } from "@/lib/theme";

const optionClass = (active: boolean) =>
  cn("inline-flex min-h-11 items-center border-2 px-3 font-bold", active ? "border-ink bg-ink text-page" : "border-line");

const LANGUAGE_NAMES = { en: "English", fr: "Français" };

function LocaleLinks({ locale }: { locale: string }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return routing.locales.map((code) => (
    <Link
      key={code}
      href={query ? `${pathname}?${query}` : pathname}
      locale={code}
      lang={code}
      aria-current={code === locale ? "true" : undefined}
      className={optionClass(code === locale)}
    >
      {LANGUAGE_NAMES[code]}
    </Link>
  ));
}

export function LocaleSwitch({ locale, label }: { locale: string; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      <Suspense>
        <LocaleLinks locale={locale} />
      </Suspense>
    </div>
  );
}

export function ThemeSwitch({
  initial,
  label,
  names,
}: {
  initial: Theme;
  label: string;
  names: Record<Theme, string>;
}) {
  const [theme, setTheme] = useState(initial);
  const choose = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {(["system", "light", "dark"] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => choose(value)}
          className={optionClass(theme === value)}
        >
          {names[value]}
        </button>
      ))}
    </div>
  );
}
