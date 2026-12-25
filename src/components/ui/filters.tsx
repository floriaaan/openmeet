import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CATEGORIES, type Category } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { present } from "@/lib/params";

type Query = Record<string, string | undefined>;

/** Filtre par catégorie : de simples liens, donc partageables et utilisables sans JavaScript. */
export function CategoryFilter({ path, query, active }: { path: string; query: Query; active?: Category }) {
  const t = useTranslations("categories");
  const chip = (key: string, href: Query, label: string, selected: boolean) => (
    <li key={key}>
      <Link
        href={{ pathname: path, query: present(href) }}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "inline-flex min-h-11 items-center border-2 px-3.5 font-semibold whitespace-nowrap hover:border-ink",
          selected ? "border-ink bg-ink text-page" : "border-line",
        )}
      >
        {label}
      </Link>
    </li>
  );
  return (
    <nav aria-label={t("label")} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex gap-2 pb-2 md:flex-wrap">
        {chip("all", { ...query, category: undefined, page: undefined }, t("all"), !active)}
        {CATEGORIES.map((id) => chip(id, { ...query, category: id, page: undefined }, t(id), id === active))}
      </ul>
    </nav>
  );
}

export function Pager({ path, query, page, hasMore }: { path: string; query: Query; page: number; hasMore: boolean }) {
  const t = useTranslations("pager");
  if (page === 1 && !hasMore) return null;
  const link = "inline-flex min-h-12 items-center border-2 border-ink px-5 font-bold hover:bg-panel";
  return (
    <nav aria-label={t("label")} className="mt-10 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={{ pathname: path, query: present({ ...query, page: page > 2 ? String(page - 1) : undefined }) }} className={link}>
          {t("previous")}
        </Link>
      ) : (
        <span />
      )}
      {hasMore && (
        <Link href={{ pathname: path, query: present({ ...query, page: String(page + 1) }) }} className={link}>
          {t("next")}
        </Link>
      )}
    </nav>
  );
}
