import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { confirmSubscription, leaveNewsletter } from "@/app/actions/newsletter";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ActionForm } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

// L'adresse contient un code personnel : elle ne doit pas partir vers un autre site.
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [pages, t, { leave }] = await Promise.all([getTranslations("pages"), getTranslations("newsletter"), searchParams]);
  return { referrer: "no-referrer", robots: "noindex", title: leave ? t("leaveTitle") : pages("verifyEmail") };
}

/** Ouvrir la page ne change rien : les robots qui visitent les liens des e-mails n'inscrivent ni ne désinscrivent personne. */
export default async function VerifyEmailPage({ searchParams }: Props) {
  const [pages, t, common, { token, leave }] = await Promise.all([
    getTranslations("pages"), getTranslations("newsletter"), getTranslations("common"), searchParams,
  ]);
  const form = "flex flex-col items-start gap-5";
  if (typeof leave === "string") {
    return (
      <AuthFrame title={t("leaveTitle")}>
        <ActionForm action={leaveNewsletter.bind(null, leave)} className={form}>
          <SubmitButton>{t("leave")}</SubmitButton>
        </ActionForm>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={pages("verifyEmail")}>
      {typeof token === "string" ? (
        <ActionForm action={confirmSubscription.bind(null, token)} className={form}>
          <p>{t("confirmText")}</p>
          <TextField label={`${t("name")} (${common("optional")})`} name="name" autoComplete="name" maxLength={80} />
          <SubmitButton>{t("confirm")}</SubmitButton>
        </ActionForm>
      ) : (
        <p>{t("noLink")}</p>
      )}
    </AuthFrame>
  );
}
