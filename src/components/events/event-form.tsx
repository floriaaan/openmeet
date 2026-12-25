import { useTranslations } from "next-intl";
import { CategoryField, usePlaceLabels } from "@/components/groups/group-form";
import { PlaceField } from "@/components/place/place-field";
import { ActionForm, type FormAction } from "@/components/ui/action-form";
import { CheckField, SelectField, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { toLocalInput } from "@/lib/dates";
import type { Event } from "@/lib/server/queries";

export type EventDraft = Partial<Event>;

export function EventForm({
  action, event, draft = event, groups, timeZone,
}: {
  action: FormAction;
  event?: Event;
  /** Valeurs proposées au départ. */
  draft?: EventDraft;
  groups?: { id: string; name: string; selected: boolean }[];
  timeZone: string;
}) {
  const t = useTranslations("event");
  const common = useTranslations("common");
  const optional = (label: string) => `${label} (${common("optional")})`;
  const zone = draft?.time_zone ?? timeZone;
  const local = (date?: string | null) => (date ? toLocalInput(new Date(date), zone) : undefined);
  return (
    <ActionForm action={action} className="flex max-w-2xl flex-col gap-6">
      <TextField label={t("name")} name="name" defaultValue={draft?.name} maxLength={120} required />
      {groups && (
        <SelectField label={t("group")} name="group_id" defaultValue={groups.find(({ selected }) => selected)?.id ?? groups[0]?.id}>
          {groups.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
      )}
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label={t("starts")} name="starts_at" type="datetime-local" defaultValue={local(draft?.starts_at)} required />
        <TextField label={optional(t("ends"))} name="ends_at" type="datetime-local" defaultValue={local(draft?.ends_at)} />
      </div>
      <SelectField label={t("timeZone")} name="time_zone" defaultValue={zone}>
        {[...new Set([zone, "UTC", ...Intl.supportedValuesOf("timeZone")])].map((id) => (
          <option key={id}>{id}</option>
        ))}
      </SelectField>
      <PlaceField labels={usePlaceLabels()} label={draft?.location_label} latitude={draft?.latitude} longitude={draft?.longitude} />
      <TextArea label={t("description")} name="description" defaultValue={draft?.description} maxLength={10000} rows={8} />
      <CategoryField label={t("category")} value={draft?.category_id} />
      <TextField label={optional(t("url"))} hint={t("urlHint")} name="external_url" type="url" defaultValue={draft?.external_url ?? undefined} maxLength={500} />
      <TextField label={optional(t("picture"))} hint={t("pictureHint")} name="picture" type="file" accept="image/jpeg,image/png,image/webp" />
      {event?.picture_path && <CheckField label={t("removePicture")} name="remove_picture" />}
      <TextField label={optional(t("attachment"))} hint={t("attachmentHint")} name="attachment" type="file" accept="application/pdf,image/jpeg,image/png" />
      {event?.attachment_path && <CheckField label={t("removeAttachment")} name="remove_attachment" />}
      <CheckField label={t("private")} hint={t("privateHint")} name="is_private" defaultChecked={draft?.is_private} />
      <SubmitButton tone="event" className="self-start">{event ? common("save") : t("create")}</SubmitButton>
    </ActionForm>
  );
}
