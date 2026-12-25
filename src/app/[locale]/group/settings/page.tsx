import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GroupGrid } from "@/components/groups/group-tile";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { myGroups } from "@/lib/server/queries";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("groupSettings") });

export default async function MyGroupsPage() {
  const viewer = await requireViewer();
  const [pages, t, rows] = await Promise.all([getTranslations("pages"), getTranslations("group"), myGroups(viewer.id)]);
  const sections = [
    { title: t("organizing"), groups: rows.filter(({ role }) => role === "organizer").map(({ group }) => group) },
    { title: t("joined"), groups: rows.filter(({ role }) => role !== "organizer").map(({ group }) => group) },
  ];
  return (
    <PageShell title={pages("groupSettings")} intro={t("mine")}>
      {rows.length === 0 && (
        <EmptyState title={t("noneYet")}>
          <div className="mt-2 flex flex-wrap gap-3">
            <ButtonLink href="/group/all">{t("findOne")}</ButtonLink>
            <ButtonLink href="/group/create" tone="outline">{t("create")}</ButtonLink>
          </div>
        </EmptyState>
      )}
      {sections.map(
        ({ title, groups }) =>
          groups.length > 0 && (
            <section key={title} className="mt-10 first:mt-0">
              <h2 className="title-2 mb-5">{title}</h2>
              <GroupGrid groups={groups} />
            </section>
          ),
      )}
    </PageShell>
  );
}
