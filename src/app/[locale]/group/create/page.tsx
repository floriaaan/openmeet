import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { createGroup } from "@/app/actions/groups";
import { SignInPrompt } from "@/components/auth/sign-in-prompt";
import { GroupForm } from "@/components/groups/group-form";
import { MeetupImport } from "@/components/meetup-import";
import { PageShell } from "@/components/page-shell";
import { getPathname } from "@/i18n/navigation";
import { readMeetupGroup } from "@/lib/meetup";
import { readFilters, type SearchParams } from "@/lib/params";
import { importFromMeetup } from "@/lib/server/meetup";
import { getViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: (await getTranslations("pages")).markup("createGroup", { group: (chunks) => chunks }),
});

export default async function CreateGroupPage({ searchParams }: { searchParams: SearchParams }) {
  const [pages, t, viewer, locale, { meetup }] = await Promise.all([
    getTranslations("pages"), getTranslations("group"), getViewer(), getLocale(), readFilters(searchParams),
  ]);
  const result = viewer && meetup ? await importFromMeetup(viewer, meetup, readMeetupGroup) : undefined;
  return (
    <PageShell title={pages.rich("createGroup", { group: (chunks) => <span className="text-group">{chunks}</span> })}>
      {viewer ? (
        <>
          <MeetupImport kind="group" address={meetup ?? ""} result={result} />
          <GroupForm key={meetup} action={createGroup} draft={result?.draft} />
        </>
      ) : (
        <SignInPrompt text={t("signInText")} next={getPathname({ href: "/group/create", locale })} />
      )}
    </PageShell>
  );
}
