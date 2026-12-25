import { getLocale, getTranslations } from "next-intl/server";
import { linkClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Theme } from "@/lib/theme";
import { LocaleSwitch, ThemeSwitch } from "./preferences";

export async function Footer({ theme }: { theme: Theme }) {
  const t = await getTranslations("footer");
  const locale = await getLocale();
  return (
    <footer className="mt-auto bg-panel pb-20 md:pb-0">
      <div className="page-width flex flex-wrap items-start justify-between gap-x-16 gap-y-8 py-10">
        <div className="max-w-sm">
          <p className="text-xl font-extrabold">OpenMeet</p>
          <p className="mt-1">{t("pitch")}</p>
          <div className="mt-3 flex flex-wrap gap-x-6">
            <Link href="/blog" className={linkClass}>
              {t("blog")}
            </Link>
            <Link href="/legal/privacy-policy" className={linkClass}>
              {t("privacy")}
            </Link>
            <a href="https://github.com/floriaaan/openmeet" className={linkClass}>
              {t("source")}
            </a>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <LocaleSwitch locale={locale} label={t("language")} />
          <ThemeSwitch
            initial={theme}
            label={t("theme")}
            names={{ system: t("themeSystem"), light: t("themeLight"), dark: t("themeDark") }}
          />
        </div>
      </div>
    </footer>
  );
}
