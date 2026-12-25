import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";

const SECTIONS = [
  { key: "groups", href: "/group/all", section: "/group", icon: "groups" },
  { key: "events", href: "/event/all", section: "/event", icon: "events" },
  { key: "chat", href: "/chat", section: "/chat", icon: "chat" },
] as const satisfies { key: string; href: string; section: string; icon: IconName }[];

export async function Header() {
  const t = await getTranslations("nav");
  return (
    <header className="page-width flex items-center gap-x-8 py-3">
      <Logo />
      <nav aria-label={t("main")} className="hidden flex-1 gap-6 md:flex">
        {SECTIONS.map(({ key, href, section }) => (
          <NavLink key={key} href={href} section={section} className={desktopLink}>
            {t(key)}
          </NavLink>
        ))}
        <NavLink href="/blog" section="/blog" className={desktopLink}>
          {t("blog")}
        </NavLink>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <ButtonLink href="/auth">{t("signIn")}</ButtonLink>
      </div>
    </header>
  );
}

const desktopLink =
  "inline-flex min-h-12 items-center border-b-4 border-transparent font-semibold hover:border-line aria-[current]:border-ink";

/** Sur téléphone, les rubriques restent sous le pouce. */
export async function TabBar() {
  const t = await getTranslations("nav");
  return (
    <nav
      aria-label={t("main")}
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t-2 border-line bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {[{ key: "home", href: "/", section: "/", icon: "home" } as const, ...SECTIONS].map(({ key, href, section, icon }) => (
        <NavLink
          key={key}
          href={href}
          section={section}
          className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-semibold aria-[current]:bg-ink aria-[current]:text-page"
        >
          <Icon name={icon} />
          {t(key)}
        </NavLink>
      ))}
    </nav>
  );
}
