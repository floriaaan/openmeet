"use client";

import type { ComponentProps } from "react";
import { Link, usePathname } from "@/i18n/navigation";

/** Lien de navigation qui signale la rubrique en cours. */
export function NavLink({ section, href, exact = false, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string; section: string; exact?: boolean }) {
  const pathname = usePathname();
  const active = exact || section === "/" ? pathname === section : pathname.startsWith(section);
  return <Link href={href} aria-current={active ? "page" : undefined} {...props} />;
}
