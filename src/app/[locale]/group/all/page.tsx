import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GroupGrid } from "@/components/groups/group-tile";
import { PageShell } from "@/components/page-shell";
import { NearMe } from "@/components/place/near-me";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CategoryFilter, Pager } from "@/components/ui/filters";
import { readFilters, type SearchParams } from "@/lib/params";
import { listGroups } from "@/lib/server/queries";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("groups") });

export default async function GroupsPage({ searchParams }: { searchParams: SearchParams }) {
  const [pages, t, place, { category, near, page, query }] = await Promise.all([
    getTranslations("pages"), getTranslations("group"), getTranslations("place"), readFilters(searchParams),
  ]);
  const { items, hasMore } = await listGroups({ category, near, page });
  return (
    <PageShell title={pages("groups")} intro={t("intro")}>
      <CategoryFilter path="/group/all" query={query} active={category} />
      <div className="mt-4 mb-8 flex flex-wrap items-center gap-3">
        <NearMe labels={{ near: place("near"), clear: place("clear"), failed: place("failed") }} />
        <ButtonLink href="/group/create" tone="group">{t("create")}</ButtonLink>
      </div>
      {items.length > 0 ? <GroupGrid groups={items} /> : <EmptyState title={t("empty")} text={t("emptyText")} />}
      <Pager path="/group/all" query={query} page={page} hasMore={hasMore} />
    </PageShell>
  );
}
