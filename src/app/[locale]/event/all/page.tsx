import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Agenda } from "@/components/events/event-cards";
import { WeekStrip } from "@/components/events/week-strip";
import { PageShell } from "@/components/page-shell";
import { NearMe } from "@/components/place/near-me";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CategoryFilter, Pager } from "@/components/ui/filters";
import { addDays, dayKey, fromLocalInput, mondayOf } from "@/lib/dates";
import { present, readFilters, type SearchParams } from "@/lib/params";
import { eventStarts, listEvents, siteTimeZone } from "@/lib/server/queries";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("events") });

// Un même jour commence jusqu'à 14 heures plus tôt ou 12 heures plus tard selon le pays.
const HOUR = 3_600_000;
const widened = (day: string) => ({ from: new Date(Date.parse(day) - 14 * HOUR), to: new Date(Date.parse(day) + 36 * HOUR) });

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const [pages, t, place, { category, near, page, day, week, query }] = await Promise.all([
    getTranslations("pages"), getTranslations("event"), getTranslations("place"), readFilters(searchParams),
  ]);
  const zone = siteTimeZone();
  const today = dayKey(new Date(), zone);
  const monday = mondayOf(day ?? week ?? today);
  const start = week && !day && mondayOf(week) !== mondayOf(today) ? monday : today;
  const [list, starts] = await Promise.all([
    day
      ? listEvents({ category, near, ...widened(day), size: 200 })
      : listEvents({ category, near, page, from: fromLocalInput(`${start}T00:00`, zone) ?? new Date() }),
    eventStarts(widened(monday).from, widened(addDays(monday, 6)).to),
  ]);
  const events = day ? list.items.filter((event) => dayKey(event.starts_at, event.time_zone) === day) : list.items;
  const filters = present(query);
  const kept = { ...filters, ...present({ day, week: day ? undefined : week }) };
  return (
    <PageShell title={pages("events")} intro={t("intro")}>
      <WeekStrip monday={monday} today={today} day={day} busy={new Set(starts.map((event) => dayKey(event.starts_at, event.time_zone)))} query={filters} />
      <div className="mt-6">
        <CategoryFilter path="/event/all" query={kept} active={category} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <NearMe labels={{ near: place("near"), clear: place("clear"), failed: place("failed") }} />
        <ButtonLink href="/event/create" tone="event">{t("create")}</ButtonLink>
        {(day || week) && <ButtonLink href={{ pathname: "/event/all", query: filters }} tone="outline">{t("showAll")}</ButtonLink>}
      </div>
      <Agenda events={events} />
      {events.length === 0 && (
        <div className="mt-8">
          <EmptyState title={t("empty")} text={t("emptyText")} />
        </div>
      )}
      {!day && <Pager path="/event/all" query={kept} page={page} hasMore={list.hasMore} />}
    </PageShell>
  );
}
