import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { acceptInvite } from "@/app/actions/groups";
import { PageShell } from "@/components/page-shell";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireViewer } from "@/lib/server/viewer";

// L'adresse contient le code d'invitation : elle ne doit pas partir vers un autre site.
export const generateMetadata = async (): Promise<Metadata> => ({
  referrer: "no-referrer",
  robots: "noindex",
  title: (await getTranslations("group"))("inviteTitle"),
});

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  await requireViewer();
  const [t, { token }] = await Promise.all([getTranslations("group"), params]);
  return (
    <PageShell narrow title={t("inviteTitle")}>
      <ActionForm action={acceptInvite.bind(null, token)} className="flex flex-col items-start gap-5">
        <SubmitButton tone="group">{t("inviteAccept")}</SubmitButton>
      </ActionForm>
    </PageShell>
  );
}
