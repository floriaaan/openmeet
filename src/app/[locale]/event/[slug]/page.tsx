import type { Metadata } from "next";
import type { DateTimeFormatOptions } from "next-intl";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { setFavoriteEvent, setParticipation } from "@/app/actions/events";
import { CategoryArt } from "@/components/category-art";
import { eventPicture } from "@/components/events/event-cards";
import { PeopleList, PersonLink } from "@/components/people";
import { PlaceMap } from "@/components/place/place-map";
import { ReportDialog } from "@/components/report-dialog";
import { ActionForm } from "@/components/ui/action-form";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { FavoriteButton } from "@/components/ui/favorite-button";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "@/components/ui/submit-button";
import { getPathname, Link } from "@/i18n/navigation";
import type { Category } from "@/lib/categories";
import { readFilters, type SearchParams } from "@/lib/params";
import { callAccess } from "@/lib/server/call";
import { getEvent, listParticipants, myPlaceAt } from "@/lib/server/queries";
import { getViewer } from "@/lib/server/viewer";

type Props = { searchParams: SearchParams; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return { robots: "noindex" };
  return { title: event.name, description: event.description.slice(0, 160), ...(event.is_private && { robots: "noindex" }) };
}

export default async function EventPage({ params, searchParams }: Props) {
  const [event, { all }] = [await getEvent((await params).slug), await readFilters(searchParams)];
  if (!event) notFound();
  const viewer = await getViewer();
  const [t, call, categories, place, format, locale, mine, participants] = await Promise.all([
    getTranslations("event"),
    getTranslations("call"),
    getTranslations("categories"),
    getTranslations("place"),
    getFormatter(),
    getLocale(),
    viewer && myPlaceAt(event.id, event.group_id, viewer.id),
    viewer && listParticipants(event.id, all ? 500 : 48),
  ]);
  const starts = new Date(event.starts_at);
  const ends = event.ends_at ? new Date(event.ends_at) : null;
  const show = (date: Date, options: DateTimeFormatOptions) => format.dateTime(date, { timeZone: event.time_zone, ...options });
  const sameDay = ends && show(ends, { dateStyle: "short" }) === show(starts, { dateStyle: "short" });
  const isOver = (ends ?? starts) < new Date();
  const picture = eventPicture(event);
  const hasCall = viewer && mine && (await callAccess(event, viewer)) === "open";
  const canEdit = mine?.isOrganizer || viewer?.isAdmin;

  return (
    <div className="page-width pb-12">
      <section className="grid bg-event-fill text-white lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col items-start gap-5 p-6 md:p-11">
          <p className="flex items-end gap-4">
            <span className="text-[clamp(6rem,16vw,12rem)] leading-[0.75] font-extrabold tracking-tighter">
              {show(starts, { day: "numeric" }).replace(/\D/g, "")}
            </span>
            <span className="text-xl leading-tight font-bold">
              {show(starts, { weekday: "long" })}
              <br />
              {show(starts, { month: "long" })}
              <br />
              {show(starts, { timeStyle: "short" })}
            </span>
          </p>
          <h1 className="title-1 mt-2">{event.name}</h1>
          <p className="flex flex-wrap gap-x-4 font-semibold">
            <span>{categories(event.category_id as Category)}</span>
            {event.is_private && (
              <span className="flex items-center gap-1.5">
                <Icon name="lock" size={18} />
                {t("privateLabel")}
              </span>
            )}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
            {isOver ? (
              <p className="font-semibold">{t("over")}</p>
            ) : !mine ? (
              <ButtonLink href={{ pathname: "/auth", query: { next: getPathname({ href: `/event/${event.slug}`, locale }) } }} tone="white">
                {t("signInToJoin")}
              </ButtonLink>
            ) : (
              <>
                {mine.isGoing && <p className="basis-full text-xl font-bold">{t("going")}</p>}
                <ActionForm action={setParticipation.bind(null, event.id, !mine.isGoing)}>
                  <SubmitButton tone={mine.isGoing ? "outline" : "white"}>{t(mine.isGoing ? "leave" : "join")}</SubmitButton>
                </ActionForm>
              </>
            )}
            {mine && <FavoriteButton active={mine.isFavorite} action={setFavoriteEvent.bind(null, event.id, !mine.isFavorite)} />}
          </div>
        </div>
        {picture ? (
          // eslint-disable-next-line @next/next/no-img-element -- droits vérifiés par notre propre adresse
          <img {...picture} sizes="(min-width: 1024px) 50vw, 100vw" alt="" fetchPriority="high" width={1200} height={600} className="h-full max-h-[36rem] w-full object-cover" />
        ) : (
          <CategoryArt category={event.category_id as Category} className="h-40 self-end text-[#c084fc] lg:h-full lg:max-h-96" />
        )}
      </section>

      <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-10">
          {event.description && (
            <Block title={t("program")}>
              <p className="max-w-prose text-lg whitespace-pre-line">{event.description}</p>
            </Block>
          )}
          {(event.external_url || event.attachment_path) && (
            <div className="flex flex-wrap gap-x-6">
              {event.external_url && (
                <a href={event.external_url} target="_blank" rel="noreferrer nofollow ugc" className={linkClass}>{t("openLink")}</a>
              )}
              {event.attachment_path && (
                <a href={`/api/media/events/${event.slug}/document`} className={linkClass}>
                  {t("download", { name: event.attachment_name ?? t("attachment") })}
                </a>
              )}
            </div>
          )}
          <Block title={`${t("participantsTitle")} (${event.participant_count})`}>
            {participants ? <PeopleList people={participants} /> : <p>{t("participantsHidden")}</p>}
            {participants && !all && event.participant_count > participants.length && (
              <Link href={{ pathname: `/event/${event.slug}`, query: { all: "1" } }} scroll={false} className={`${linkClass} mt-4`}>{t("showEveryone")}</Link>
            )}
          </Block>
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          <Block title={t("when")}>
            <p>
              <time dateTime={event.starts_at}>{show(starts, { dateStyle: "full", timeStyle: "short" })}</time>
              {ends && <> {t("until", { date: show(ends, sameDay ? { timeStyle: "short" } : { dateStyle: "full", timeStyle: "short" }) })}</>}
              <span className="block text-muted">{event.time_zone}</span>
            </p>
          </Block>
          {event.location_label && (
            <Block title={t("where")}>
              <p className="mb-3">{event.location_label}</p>
              {event.latitude !== null && event.longitude !== null && (
                <PlaceMap
                  latitude={event.latitude}
                  longitude={event.longitude}
                  labels={{
                    showMap: place("showMap"), mapNotice: place("mapNotice"), mapOf: place("mapOf", { place: event.location_label }),
                    openMap: place("openMap"), zoomIn: place("zoomIn"), zoomOut: place("zoomOut"),
                  }}
                />
              )}
            </Block>
          )}
          <Block title={t("organizedBy")}>
            <Link href={`/group/${event.group.slug}`} className="flex min-h-14 items-center bg-group-soft px-4 text-lg font-extrabold text-group-ink hover:opacity-90">
              {event.group.name}
            </Link>
            <div className="mt-3"><PersonLink person={event.host} /></div>
          </Block>
          <div className="flex flex-wrap gap-3">
            {hasCall && (
              <ButtonLink href={`/event/${event.slug}/call`} tone="event">
                <Icon name="video" size={20} />
                {call("join")}
              </ButtonLink>
            )}
            {canEdit && <ButtonLink href={`/event/${event.slug}/edit`} tone="event">{t("edit")}</ButtonLink>}
            {viewer && <ReportDialog target={{ event_id: event.id }} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="title-3 mb-3">{title}</h2>
      {children}
    </section>
  );
}
