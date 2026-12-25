import { useTranslations } from "next-intl";
import { PlaceField } from "@/components/place/place-field";
import { ActionForm, type FormAction } from "@/components/ui/action-form";
import { CheckField, SelectField, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORIES } from "@/lib/categories";
import type { Group } from "@/lib/server/queries";

export const usePlaceLabels = () => {
  const t = useTranslations("place");
  return {
    address: t("address"), addressHint: t("addressHint"), search: t("search"), results: t("results"),
    none: t("none"), unavailable: t("unavailable"), chosen: t("chosen"),
  };
};

export function CategoryField({ label, value }: { label: string; value?: string }) {
  const t = useTranslations("categories");
  return (
    <SelectField label={label} name="category_id" defaultValue={value ?? "other"}>
      {CATEGORIES.map((id) => (
        <option key={id} value={id}>
          {t(id)}
        </option>
      ))}
    </SelectField>
  );
}

export function GroupForm({ action, group, draft = group }: { action: FormAction; group?: Group; draft?: Partial<Group> }) {
  const t = useTranslations("group");
  const common = useTranslations("common");
  return (
    <ActionForm action={action} className="flex max-w-2xl flex-col gap-6">
      <TextField label={t("name")} name="name" defaultValue={draft?.name} maxLength={80} required />
      <TextArea label={t("description")} name="description" defaultValue={draft?.description} maxLength={5000} />
      <CategoryField label={t("category")} value={draft?.category_id} />
      <TextField label={`${t("tags")} (${common("optional")})`} hint={t("tagsHint")} name="tags" defaultValue={draft?.tags?.join(", ")} maxLength={300} />
      <PlaceField labels={usePlaceLabels()} label={draft?.location_label} latitude={draft?.latitude} longitude={draft?.longitude} />
      <CheckField
        label={t("private")}
        hint={group && !group.is_private ? `${t("privateHint")} ${t("privateWarning")}` : t("privateHint")}
        name="is_private"
        defaultChecked={group?.is_private}
      />
      <SubmitButton tone="group" className="self-start">{group ? common("save") : t("create")}</SubmitButton>
    </ActionForm>
  );
}
