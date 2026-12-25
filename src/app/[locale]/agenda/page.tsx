import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Agenda, EventRow } from "@/components/events/event-cards";
import { GroupGrid } from "@/components/groups/group-tile";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { myAgenda } from "@/lib/server/queries";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("agenda") });

export default async function AgendaPage() {
  const viewer = await requireViewer();
  const [pages, t, home, { going, events, groups }] = await Promise.all([
    getTranslations("pages"), getTranslations("agenda"), getTranslations("home"), myAgenda(viewer.id),
  ]);
  const isEmpty = going.length + events.length + groups.length === 0;
  return (
    <PageShell title={pages("agenda")}>
      {isEmpty && (
        <EmptyState title={t("empty")} text={t("emptyText")}>
          <ButtonLink href="/event/all" tone="event">{home("allEvents")}</ButtonLink>
        </EmptyState>
      )}
      {going.length > 0 && <Agenda events={going} />}
      {events.length > 0 && (
        <section className="mt-12">
          <h2 className="title-2 mb-5">{t("favoriteEvents")}</h2>
          {events.map((event) => (
            <EventRow key={event.id} event={event} withDate />
          ))}
        </section>
      )}
      {groups.length > 0 && (
        <section className="mt-12">
          <h2 className="title-2 mb-5">{t("favoriteGroups")}</h2>
          <GroupGrid groups={groups} />
        </section>
      )}
    </PageShell>
  );
}
