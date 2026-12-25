import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setNewPassword } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ActionForm } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("auth"))("newPasswordTitle") });

export default async function NewPasswordPage() {
  await requireViewer();
  const t = await getTranslations("auth");
  return (
    <AuthFrame title={t("newPasswordTitle")}>
      <ActionForm action={setNewPassword} className="flex flex-col gap-5">
        <TextField label={t("newPassword")} hint={t("passwordHint")} name="password" type="password" autoComplete="new-password" required />
        <SubmitButton>{t("saveNewPassword")}</SubmitButton>
      </ActionForm>
    </AuthFrame>
  );
}
