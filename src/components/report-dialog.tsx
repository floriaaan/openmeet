import { useTranslations } from "next-intl";
import { report, type ReportTarget } from "@/app/actions/reports";
import { ActionForm } from "@/components/ui/action-form";
import { Dialog } from "@/components/ui/dialog";
import { SelectField, TextArea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "@/components/ui/submit-button";
import { REPORT_REASONS } from "@/lib/schemas";

export function ReportForm({ target }: { target: ReportTarget }) {
  const t = useTranslations("report");
  const common = useTranslations("common");
  return (
    <ActionForm action={report.bind(null, target)} className="flex flex-col gap-5">
      <SelectField label={t("reason")} name="reason">
        {REPORT_REASONS.map((reason) => (
          <option key={reason} value={reason}>
            {t(reason)}
          </option>
        ))}
      </SelectField>
      <TextArea label={`${t("details")} (${common("optional")})`} name="details" maxLength={2000} rows={4} />
      <SubmitButton>{t("send")}</SubmitButton>
    </ActionForm>
  );
}

export function ReportDialog({ target }: { target: ReportTarget }) {
  const t = useTranslations("report");
  const common = useTranslations("common");
  return (
    <Dialog
      title={t("title")}
      close={common("close")}
      trigger={
        <>
          <Icon name="flag" size={20} />
          {t("open")}
        </>
      }
    >
      <ReportForm target={target} />
    </Dialog>
  );
}
