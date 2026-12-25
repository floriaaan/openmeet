import { useTranslations } from "next-intl";
import type { FormState } from "@/lib/form";
import { ActionForm } from "./action-form";
import { Icon } from "./icon";
import { SubmitButton } from "./submit-button";

/** « action » est déjà liée à l'état voulu après le clic. */
export function FavoriteButton({ active, action }: { active: boolean; action: () => Promise<FormState> }) {
  const t = useTranslations("common");
  return (
    <ActionForm action={action}>
      <SubmitButton tone="outline">
        <Icon name="star" size={20} className={active ? "fill-current" : undefined} />
        {t(active ? "unfavorite" : "favorite")}
      </SubmitButton>
    </ActionForm>
  );
}
