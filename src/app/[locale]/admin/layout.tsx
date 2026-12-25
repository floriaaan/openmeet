import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { NavLink } from "@/components/layout/nav-link";
import { requireAdmin } from "@/lib/server/viewer";

const PAGES = [
  { key: "admin", href: "/admin" },
  { key: "adminSecurity", href: "/admin/security" },
  { key: "adminThemes", href: "/admin/themes" },
  { key: "adminSettings", href: "/admin/settings" },
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const [pages, t] = await Promise.all([getTranslations("pages"), getTranslations("admin")]);
  return (
    <>
      <nav aria-label={t("menu")} className="page-width overflow-x-auto border-b-2 border-line">
        <ul className="flex gap-6">
          {PAGES.map(({ key, href }) => (
            <li key={key}>
              <NavLink href={href} section={href} exact={href === "/admin"} className="inline-flex min-h-12 items-center border-b-4 border-transparent font-semibold whitespace-nowrap aria-[current]:border-ink">
                {pages(key)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </>
  );
}
