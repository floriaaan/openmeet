import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ActionForm, type FormAction } from "./action-form";
import { Dialog } from "./dialog";
import { SubmitButton } from "./submit-button";

/** Une suppression demande toujours une seconde confirmation. */
export function ConfirmDelete({ action, title, text, confirm, trigger = title }: { action: FormAction; title: string; text: string; confirm?: string; trigger?: ReactNode }) {
  const t = useTranslations("common");
  return (
    <Dialog trigger={trigger} title={title} close={t("cancel")}>
      <p>{text}</p>
      <ActionForm action={action} className="flex flex-col gap-3">
        <SubmitButton tone="danger">{confirm ?? t("delete")}</SubmitButton>
      </ActionForm>
    </Dialog>
  );
}
