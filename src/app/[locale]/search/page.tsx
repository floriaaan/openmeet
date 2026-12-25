import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { EventPoster } from "@/components/events/event-cards";
import { GroupGrid } from "@/components/groups/group-tile";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { getPathname } from "@/i18n/navigation";
import { readFilters, type SearchParams } from "@/lib/params";
import { search } from "@/lib/server/search";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: (await getTranslations("pages"))("search"),
  robots: "noindex",
});

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const [pages, t, locale, { q }] = await Promise.all([
    getTranslations("pages"), getTranslations("search"), getLocale(), readFilters(searchParams),
  ]);
  const found = q ? await search(q) : undefined;
  return (
    <PageShell title={pages("search")}>
      <form action={getPathname({ href: "/search", locale })} role="search" className="flex max-w-3xl flex-wrap items-end gap-3">
        <TextField key={q} label={t("label")} hint={t("intro")} name="q" type="search" defaultValue={q} placeholder={t("placeholder")} maxLength={100} className="flex-[1_1_18rem]" />
        <Button type="submit">{t("submit")}</Button>
      </form>
      <div className="mt-10 flex flex-col gap-12">
        {found === null && <Notice tone="warning">{t("unavailable")}</Notice>}
        {found?.groups.length === 0 && found.events.length === 0 && <EmptyState title={t("none", { query: q })} text={t("noneText")} />}
        {found && found.groups.length > 0 && (
          <section>
            <h2 className="title-2 mb-5">{t("groups")}</h2>
            <GroupGrid groups={found.groups} />
          </section>
        )}
        {found && found.events.length > 0 && (
          <section>
            <h2 className="title-2 mb-5">{t("events")}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {found.events.map((event, index) => (
                <li key={event.id}>
                  <EventPoster event={event} index={index} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageShell>
  );
}
