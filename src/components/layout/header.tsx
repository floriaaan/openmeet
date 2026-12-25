import { getTranslations } from "next-intl/server";
import { signOut } from "@/app/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass, ButtonLink } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { getViewer, type Viewer } from "@/lib/server/viewer";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { UnreadBadge } from "./unread-badge";

const SECTIONS = [
  { key: "groups", href: "/group/all", section: "/group", icon: "groups" },
  { key: "events", href: "/event/all", section: "/event", icon: "events" },
  { key: "chat", href: "/chat", section: "/chat", icon: "chat" },
] as const satisfies { key: string; href: string; section: string; icon: IconName }[];

export async function Header() {
  const [t, viewer] = await Promise.all([getTranslations("nav"), getViewer()]);
  return (
    <header className="page-width flex items-center gap-x-2 py-3 sm:gap-x-8">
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
        <Link href="/search" className="inline-flex size-12 items-center justify-center hover:bg-panel">
          <Icon name="search" />
          <span className="sr-only">{t("search")}</span>
        </Link>
        {viewer ? <AccountMenu viewer={viewer} /> : <ButtonLink href="/auth" className="px-3 whitespace-nowrap sm:px-5">{t("signIn")}</ButtonLink>}
      </div>
    </header>
  );
}

const menuItem = "flex min-h-12 w-full items-center px-4 text-left font-semibold hover:bg-panel";

async function AccountMenu({ viewer }: { viewer: Viewer }) {
  const t = await getTranslations("nav");
  return (
    <>
      <button type="button" popoverTarget="create-menu" className={buttonClass("solid", "max-sm:hidden")}>
        <Icon name="plus" size={20} />
        {t("create")}
      </button>
      <div id="create-menu" popover="auto" className="menu-panel">
        <Link href="/group/create" className={menuItem}>
          {t("createGroup")}
        </Link>
        <Link href="/event/create" className={menuItem}>
          {t("createEvent")}
        </Link>
      </div>
      <Link href="/notifications" className="relative inline-flex size-12 items-center justify-center hover:bg-panel">
        <Icon name="bell" />
        <span className="sr-only">{t("notifications")}</span>
        <UnreadBadge initial={viewer.unread} label={t("unread", { count: 2 }).replace("2", "#")} />
      </Link>
      <button type="button" popoverTarget="account-menu" className="p-1">
        <span className="sr-only">{t("account")}</span>
        <Avatar name={viewer.name} path={viewer.avatar} />
      </button>
      <div id="account-menu" popover="auto" className="menu-panel">
        <p className="border-b-2 border-line px-4 py-3 font-extrabold">{viewer.name}</p>
        <Link href="/agenda" className={menuItem}>
          {t("agenda")}
        </Link>
        <Link href="/profile/settings" className={menuItem}>
          {t("profile")}
        </Link>
        <Link href="/group/settings" className={menuItem}>
          {t("myGroups")}
        </Link>
        {viewer.isAdmin && (
          <Link href="/admin" className={menuItem}>
            {t("admin")}
          </Link>
        )}
        <form action={signOut}>
          <button type="submit" className={`${menuItem} border-t-2 border-line`}>
            {t("signOut")}
          </button>
        </form>
      </div>
    </>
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
