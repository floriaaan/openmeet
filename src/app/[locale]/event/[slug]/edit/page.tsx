import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { deleteEvent, updateEvent } from "@/app/actions/events";
import { EventForm } from "@/components/events/event-form";
import { PageShell } from "@/components/page-shell";
import { linkClass } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { Link } from "@/i18n/navigation";
import { getEvent, myPlaceAt } from "@/lib/server/queries";
import { requireViewer } from "@/lib/server/viewer";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [t, found] = [await getTranslations("event"), await getEvent((await params).slug)];
  return { robots: "noindex", title: found ? t("editTitle", { name: found.name }) : undefined };
}

export default async function EditEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const viewer = await requireViewer();
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const { isOrganizer } = await myPlaceAt(event.id, event.group_id, viewer.id);
  if (!isOrganizer && !viewer.isAdmin) notFound();
  const t = await getTranslations("event");
  return (
    <PageShell title={t("editTitle", { name: event.name })}>
      <Link href={`/event/${event.slug}`} className={`${linkClass} -mt-4 mb-6`}>{event.name}</Link>
      <EventForm action={updateEvent.bind(null, event.id)} event={event} timeZone={event.time_zone} />
      <section className="mt-12 max-w-2xl border-t-2 border-line pt-8">
        <h2 className="title-2 mb-4">{t("deleteTitle")}</h2>
        <p className="mb-4">{t("deleteText")}</p>
        <ConfirmDelete action={deleteEvent.bind(null, event.id)} title={t("deleteTitle")} text={t("deleteText")} />
      </section>
    </PageShell>
  );
}
