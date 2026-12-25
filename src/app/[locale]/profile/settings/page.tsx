import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { changeEmail, changePassword, deleteAccount, updatePhone, updateProfile } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";
import { ActionForm } from "@/components/ui/action-form";
import { linkClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CheckField, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Link } from "@/i18n/navigation";
import { myAccount } from "@/lib/server/account";
import { getProfile } from "@/lib/server/queries";
import { supabase } from "@/lib/server/supabase";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("profileSettings") });

const form = "flex flex-col gap-5";

export default async function ProfileSettingsPage() {
  const viewer = await requireViewer();
  const [pages, t, auth, common, profile, account, { data: secret }] = await Promise.all([
    getTranslations("pages"),
    getTranslations("profile"),
    getTranslations("auth"),
    getTranslations("common"),
    getProfile(viewer.id),
    myAccount(),
    (await supabase()).from("profile_private").select("phone").eq("user_id", viewer.id).maybeSingle(),
  ]);
  const password = account?.hasPassword && (
    <TextField label={t("currentPassword")} name="current_password" type="password" autoComplete="current-password" required />
  );
  return (
    <PageShell title={pages("profileSettings")}>
      <Link href={`/profile/${viewer.id}`} className={`${linkClass} -mt-4 mb-6`}>{t("see")}</Link>
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className="title-2 mb-5">{t("public")}</h2>
          <ActionForm action={updateProfile} className={form}>
            <TextField label={t("name")} name="full_name" defaultValue={viewer.name} autoComplete="name" maxLength={80} required />
            <TextArea label={t("bio")} hint={t("bioHint")} name="bio" defaultValue={profile?.bio} maxLength={500} rows={4} />
            <TextField label={t("photo")} hint={t("photoHint")} name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
            {viewer.avatar && <CheckField label={t("removePhoto")} name="remove_photo" />}
            <SubmitButton className="self-start">{common("save")}</SubmitButton>
          </ActionForm>
          <h2 className="title-2 mt-12 mb-5">{t("private")}</h2>
          <ActionForm action={updatePhone} className={form}>
            <TextField label={t("phone")} hint={t("phoneHint")} name="phone" type="tel" autoComplete="tel" defaultValue={secret?.phone ?? ""} maxLength={25} />
            <SubmitButton tone="outline" className="self-start">{common("save")}</SubmitButton>
          </ActionForm>
        </section>
        <section>
          <h2 className="title-2 mb-3">{t("sign")}</h2>
          <p className="mb-5 wrap-anywhere">{t("currentEmail", { email: account?.email ?? "" })}</p>
          {account?.hasPassword ? (
            <>
              <ActionForm action={changeEmail} className={form}>
                <TextField label={t("newEmail")} name="email" type="email" autoComplete="email" required />
                {password}
                <SubmitButton tone="outline" className="self-start">{t("changeEmail")}</SubmitButton>
              </ActionForm>
              <ActionForm action={changePassword} className={`${form} mt-10`}>
                <TextField label={auth("newPassword")} hint={auth("passwordHint")} name="password" type="password" autoComplete="new-password" required />
                {password}
                <SubmitButton tone="outline" className="self-start">{t("changePassword")}</SubmitButton>
              </ActionForm>
            </>
          ) : (
            <p>{t("noPassword")}</p>
          )}
          <h2 className="title-2 mt-12 mb-3">{t("deleteTitle")}</h2>
          <p className="mb-5">{t("deleteText")}</p>
          <Dialog trigger={t("deleteTitle")} title={t("deleteTitle")} close={common("cancel")}>
            <p>{t("deleteText")}</p>
            <ActionForm action={deleteAccount} className={form}>
              {password}
              <SubmitButton tone="danger">{t("deleteConfirm")}</SubmitButton>
            </ActionForm>
          </Dialog>
        </section>
      </div>
    </PageShell>
  );
}
