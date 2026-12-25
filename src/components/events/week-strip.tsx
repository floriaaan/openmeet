import type { DateTimeFormatOptions } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { addDays } from "@/lib/dates";

type Query = Record<string, string>;

/** Les sept jours d'une semaine. Un point signale les jours où il se passe quelque chose. */
export async function WeekStrip({ monday, today, day, busy, query }: { monday: string; today: string; day?: string; busy: Set<string>; query: Query }) {
  const [t, format] = await Promise.all([getTranslations("event"), getFormatter()]);
  const show = (key: string, options: DateTimeFormatOptions) => format.dateTime(new Date(key), { ...options, timeZone: "UTC" });
  const arrow = (week: string, icon: "back" | "next", label: string) => (
    <Link href={{ pathname: "/event/all", query: { ...query, week } }} aria-label={label} className="inline-flex size-12 items-center justify-center border-2 border-line hover:border-ink">
      <Icon name={icon} />
    </Link>
  );
  return (
    <nav aria-label={t("week", { date: show(monday, { day: "numeric", month: "long" }) })}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="title-3" aria-hidden="true">{t("week", { date: show(monday, { day: "numeric", month: "long" }) })}</p>
        <div className="flex gap-2">
          {arrow(addDays(monday, -7), "back", t("previousWeek"))}
          {arrow(addDays(monday, 7), "next", t("nextWeek"))}
        </div>
      </div>
      <ul className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: 7 }, (_, index) => addDays(monday, index)).map((key) => (
          <li key={key}>
            <Link
              href={{ pathname: "/event/all", query: { ...query, day: key } }}
              aria-current={key === day ? "date" : undefined}
              className={cn(
                "flex min-h-24 flex-col items-center justify-center gap-1 py-2 hover:opacity-85",
                key === day ? "bg-event-deep text-white" : busy.has(key) ? "bg-event-soft text-event-ink" : "bg-panel",
                key === today && "underline decoration-2 underline-offset-4",
              )}
            >
              <span className="sr-only">
                {show(key, { weekday: "long", day: "numeric", month: "long" })}
                {busy.has(key) && `, ${t("dayBusy")}`}
              </span>
              <span aria-hidden="true" className="text-sm font-semibold sm:text-base">{show(key, { weekday: "short" })}</span>
              <span aria-hidden="true" className="text-2xl leading-none font-extrabold sm:text-4xl">{Number(key.slice(8))}</span>
              <span className={cn("size-2", busy.has(key) && "bg-current")} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
