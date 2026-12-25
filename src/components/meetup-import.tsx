import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { MeetupError } from "@/lib/server/meetup";

type Props = { kind: "event" | "group"; address: string; group?: string; result?: { error?: MeetupError } };

/** Simple formulaire d'adresse : la page se recharge avec les champs remplis. */
export function MeetupImport({ kind, address, group, result }: Props) {
  const t = useTranslations("meetup");
  return (
    <section className="mb-10 max-w-2xl bg-panel p-5">
      <h2 className="title-3">{t("title")}</h2>
      <p className="mt-1 mb-4">{t("hint")}</p>
      <form className="flex flex-wrap items-end gap-3">
        {group && <input type="hidden" name="group" value={group} />}
        <div className="flex-[1_1_16rem]">
          <label htmlFor="meetup" className="mb-1.5 block font-bold">{t(kind === "event" ? "eventUrl" : "groupUrl")}</label>
          <input
            id="meetup"
            name="meetup"
            type="url"
            required
            maxLength={300}
            defaultValue={address}
            placeholder="https://www.meetup.com/"
            className="min-h-12 w-full border-2 border-field bg-page px-3"
          />
        </div>
        <Button type="submit" tone="outline">{t("import")}</Button>
      </form>
      {result && (
        <p role={result.error ? "alert" : "status"} className="mt-4 font-semibold">{t(result.error ?? "done")}</p>
      )}
    </section>
  );
}
