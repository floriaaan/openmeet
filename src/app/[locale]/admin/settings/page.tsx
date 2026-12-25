import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { addAdmin, deleteAlert, publishAlert, removeAdmin } from "@/app/actions/admin";
import { PageShell } from "@/components/page-shell";
import { PersonLink } from "@/components/people";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { SelectField, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { listAdmins } from "@/lib/server/admin";
import { listAlerts } from "@/lib/server/alerts";
import { requireAdmin } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("adminSettings") });

export default async function AdminSettingsPage() {
  await requireAdmin();
  const [pages, t, common, admins, alerts] = await Promise.all([
    getTranslations("pages"), getTranslations("admin"), getTranslations("common"), listAdmins(), listAlerts(),
  ]);
  const row = "flex flex-wrap items-center justify-between gap-3 border-t-2 border-line py-3";
  return (
    <PageShell title={pages("adminSettings")}>
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className="title-2 mb-3">{t("admins")}</h2>
          <p className="mb-4">{t("adminsText")}</p>
          <ul className="mb-6">
            {admins.map((person) => (
              <li key={person.id} className={row}>
                <PersonLink person={person} />
                {admins.length > 1 && (
                  <ConfirmDelete
                    action={removeAdmin.bind(null, person.id)}
                    title={t("removeAdmin")}
                    text={t("removeAdminText", { name: person.full_name })}
                    confirm={t("removeAdmin")}
                  />
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={addAdmin} className="flex flex-col gap-5">
            <TextField label={t("addEmail")} name="email" type="email" autoComplete="off" required />
            <SubmitButton className="self-start">{t("add")}</SubmitButton>
          </ActionForm>
        </section>
        <section>
          <h2 className="title-2 mb-3">{t("alerts")}</h2>
          <p className="mb-4">{t("alertsText")}</p>
          <ul className="mb-6">
            {alerts.map(({ id, title }) => (
              <li key={id} className={row}>
                <strong>{title}</strong>
                <ConfirmDelete action={deleteAlert.bind(null, id)} title={common("delete")} text={t("alertDeleteText")} />
              </li>
            ))}
          </ul>
          <ActionForm action={publishAlert} className="flex flex-col gap-5">
            <TextField label={t("alertTitle")} name="title" maxLength={120} required />
            <TextArea label={`${t("alertBody")} (${common("optional")})`} name="body" maxLength={500} rows={3} />
            <SelectField label={t("alertLevel")} name="level">
              <option value="info">{t("info")}</option>
              <option value="warning">{t("warning")}</option>
            </SelectField>
            <SubmitButton className="self-start">{t("publish")}</SubmitButton>
          </ActionForm>
        </section>
      </div>
    </PageShell>
  );
}
