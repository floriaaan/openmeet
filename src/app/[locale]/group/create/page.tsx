import { getLocale, getTranslations } from "next-intl/server";
import { createGroup } from "@/app/actions/groups";
import { SignInPrompt } from "@/components/auth/sign-in-prompt";
import { GroupForm } from "@/components/groups/group-form";
import { PageShell } from "@/components/page-shell";
import { getPathname } from "@/i18n/navigation";
import { getViewer } from "@/lib/server/viewer";

export default async function CreateGroupPage() {
  const [pages, t, viewer, locale] = await Promise.all([
    getTranslations("pages"), getTranslations("group"), getViewer(), getLocale(),
  ]);
  return (
    <PageShell title={pages.rich("createGroup", { group: (chunks) => <span className="text-group">{chunks}</span> })}>
      {viewer ? (
        <GroupForm action={createGroup} />
      ) : (
        <SignInPrompt text={t("signInText")} next={getPathname({ href: "/group/create", locale })} />
      )}
    </PageShell>
  );
}
