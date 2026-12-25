import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { createEvent } from "@/app/actions/events";
import { SignInPrompt } from "@/components/auth/sign-in-prompt";
import { EventForm } from "@/components/events/event-form";
import { PageShell } from "@/components/page-shell";
import { MeetupImport } from "@/components/meetup-import";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getPathname } from "@/i18n/navigation";
import { readFilters, type SearchParams } from "@/lib/params";
import { readMeetupEvent } from "@/lib/meetup";
import { importFromMeetup } from "@/lib/server/meetup";
import { myGroups, siteTimeZone } from "@/lib/server/queries";
import { getViewer, type Viewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: (await getTranslations("pages")).markup("createEvent", { event: (chunks) => chunks }),
});

export default async function CreateEventPage({ searchParams }: { searchParams: SearchParams }) {
  const [pages, t, viewer, locale, { group, meetup }] = await Promise.all([
    getTranslations("pages"), getTranslations("event"), getViewer(), getLocale(), readFilters(searchParams),
  ]);
  return (
    <PageShell title={pages.rich("createEvent", { event: (chunks) => <span className="text-event">{chunks}</span> })}>
      {viewer ? (
        <CreateForm viewer={viewer} selected={group} meetup={meetup} />
      ) : (
        <SignInPrompt text={t("signInText")} next={getPathname({ href: "/event/create", locale })} />
      )}
    </PageShell>
  );
}

async function CreateForm({ viewer, selected, meetup }: { viewer: Viewer; selected?: string; meetup?: string }) {
  const [t, group, rows] = await Promise.all([getTranslations("event"), getTranslations("group"), myGroups(viewer.id)]);
  const groups = rows
    .filter(({ role }) => role === "organizer")
    .map(({ group: { id, name, slug } }) => ({ id, name, selected: slug === selected }));
  if (groups.length === 0) {
    return (
      <EmptyState title={t("needGroup")}>
        <ButtonLink href="/group/create" tone="group">{group("create")}</ButtonLink>
      </EmptyState>
    );
  }
  const result = meetup ? await importFromMeetup(viewer, meetup, readMeetupEvent) : undefined;
  return (
    <>
      <MeetupImport kind="event" address={meetup ?? ""} group={selected} result={result} />
      <EventForm
        // Un nouvel import remplace les champs déjà affichés.
        key={meetup}
        action={createEvent}
        draft={result?.draft && { ...result.draft, external_url: result.url }}
        groups={groups}
        timeZone={siteTimeZone()}
      />
    </>
  );
}
