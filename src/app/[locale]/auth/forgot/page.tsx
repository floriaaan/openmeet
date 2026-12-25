import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requestPasswordReset } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ActionForm } from "@/components/ui/action-form";
import { linkClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { Link } from "@/i18n/navigation";
import { env } from "@/lib/server/env";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("auth"))("forgotTitle") });

export default async function ForgotPasswordPage() {
  const t = await getTranslations("auth");
  const { SMTP_HOST, CONTACT_EMAIL } = env();
  return (
    <AuthFrame title={t("forgotTitle")} intro={SMTP_HOST ? t("forgotText") : undefined}>
      {SMTP_HOST ? (
        <ActionForm action={requestPasswordReset} className="flex flex-col gap-5">
          <TextField label={t("email")} name="email" type="email" autoComplete="email" required />
          <SubmitButton>{t("sendLink")}</SubmitButton>
        </ActionForm>
      ) : (
        <Notice>{t("noEmailService", { contact: CONTACT_EMAIL })}</Notice>
      )}
      <Link href="/auth" className={`${linkClass} mt-4`}>{t("backToSignIn")}</Link>
    </AuthFrame>
  );
}
