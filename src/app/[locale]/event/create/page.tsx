import { getLocale, getTranslations } from "next-intl/server";
import { createEvent } from "@/app/actions/events";
import { SignInPrompt } from "@/components/auth/sign-in-prompt";
import { EventForm } from "@/components/events/event-form";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getPathname } from "@/i18n/navigation";
import { readFilters, type SearchParams } from "@/lib/params";
import { myGroups, siteTimeZone } from "@/lib/server/queries";
import { getViewer, type Viewer } from "@/lib/server/viewer";

export default async function CreateEventPage({ searchParams }: { searchParams: SearchParams }) {
  const [pages, t, viewer, locale, { group }] = await Promise.all([
    getTranslations("pages"), getTranslations("event"), getViewer(), getLocale(), readFilters(searchParams),
  ]);
  return (
    <PageShell title={pages.rich("createEvent", { event: (chunks) => <span className="text-event">{chunks}</span> })}>
      {viewer ? (
        <CreateForm viewer={viewer} selected={group} />
      ) : (
        <SignInPrompt text={t("signInText")} next={getPathname({ href: "/event/create", locale })} />
      )}
    </PageShell>
  );
}

async function CreateForm({ viewer, selected }: { viewer: Viewer; selected?: string }) {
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
  return <EventForm action={createEvent} groups={groups} timeZone={siteTimeZone()} />;
}
