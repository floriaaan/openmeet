import { getFormatter, getTranslations } from "next-intl/server";
import { CategoryArt } from "@/components/category-art";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { dayKey } from "@/lib/dates";
import type { EventCard } from "@/lib/server/queries";

const TONES = [
  { box: "bg-event-fill text-white", art: "text-[#c084fc]" },
  { box: "bg-event-soft text-event-ink", art: "text-event-fill" },
  { box: "bg-event-deep text-white", art: "text-[#a78bfa]" },
  { box: "bg-event-mid text-event-ink", art: "text-[#6b21a8]" },
];

/** Deux tailles : le navigateur prend la plus petite qui suffit à son écran. */
export function eventPicture(event: Pick<EventCard, "slug" | "picture_path">) {
  if (!event.picture_path) return null;
  const src = `/api/media/events/${event.slug}/picture?v=${event.picture_path.slice(-13, -5)}`;
  return { src, srcSet: `${src}&small 640w, ${src} 1200w` };
}

/** Grande affiche : la date d'abord. */
export async function EventPoster({ event, index }: { event: EventCard; index: number }) {
  const [t, format] = await Promise.all([getTranslations("event"), getFormatter()]);
  const tone = TONES[index % TONES.length]!;
  const date = new Date(event.starts_at);
  const options = { timeZone: event.time_zone };
  const picture = eventPicture(event);
  return (
    <Link href={`/event/${event.slug}`} className={cn("flex h-full min-h-[25rem] flex-col hover:opacity-90", tone.box)}>
      <span className="flex items-start justify-between gap-3 px-5 pt-4">
        <span className="text-7xl leading-none font-extrabold tracking-tighter">
          {format.dateTime(date, { ...options, day: "numeric" }).replace(/\D/g, "")}
        </span>
        <time dateTime={event.starts_at} className="text-right leading-snug font-semibold">
          {format.dateTime(date, { ...options, weekday: "long" })}
          <br />
          {format.dateTime(date, { ...options, month: "long" })}
          <br />
          {format.dateTime(date, { ...options, timeStyle: "short" })}
        </time>
      </span>
      <span className="mt-4 px-5 text-[1.7rem] leading-[1.08] font-extrabold text-balance">{event.name}</span>
      <span className="mt-2.5 mb-5 px-5">
        <span className="block">{event.group.name}</span>
        {event.location_label && <span className="line-clamp-2">{event.location_label}</span>}
        <span className="flex items-center gap-1.5 pt-1 font-semibold">
          {event.is_private && <Icon name="lock" size={18} />}
          {t("participants", { count: event.participant_count })}
        </span>
      </span>
      <span className="mt-auto block">
        {picture ? (
          // eslint-disable-next-line @next/next/no-img-element -- droits vérifiés par notre propre adresse
          <img {...picture} sizes="(min-width: 1024px) 25rem, 100vw" alt="" loading="lazy" width={600} height={300} className="h-40 w-full object-cover" />
        ) : (
          <CategoryArt category={event.category_id as Category} className={tone.art} />
        )}
      </span>
    </Link>
  );
}

/** Ligne d'agenda : l'heure, le titre, le lieu. */
export async function EventRow({ event, withDate = false }: { event: EventCard; withDate?: boolean }) {
  const [t, format] = await Promise.all([getTranslations("event"), getFormatter()]);
  return (
    <Link
      href={`/event/${event.slug}`}
      className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 border-t-2 border-line py-4 hover:bg-panel sm:grid-cols-[5.5rem_minmax(0,1fr)_auto]"
    >
      <time dateTime={event.starts_at} className="text-lg font-bold text-event tabular-nums">
        {format.dateTime(new Date(event.starts_at), {
          timeZone: event.time_zone,
          ...(withDate ? { day: "numeric", month: "short" } : { timeStyle: "short" }),
        })}
      </time>
      <span>
        <span className="flex items-center gap-2 text-xl leading-tight font-extrabold">
          {event.name}
          {event.is_private && <Icon name="lock" size={18} />}
        </span>
        <span className="text-muted">
          <span className="font-semibold text-group">{event.group.name}</span>
          {event.location_label && `, ${event.location_label}`}
        </span>
      </span>
      <span className="col-start-2 text-muted sm:col-start-3 sm:text-right">
        {t("participants", { count: event.participant_count })}
      </span>
    </Link>
  );
}

/** Événements regroupés par jour, avec la date en grand. */
export async function Agenda({ events }: { events: EventCard[] }) {
  const format = await getFormatter();
  const days = Map.groupBy(events, (event) => dayKey(event.starts_at, event.time_zone));
  return [...days].map(([day, list]) => {
    const date = new Date(day);
    return (
      <section key={day} className="mt-8 flex flex-wrap gap-x-8 gap-y-2">
        <h2 className="flex shrink-0 basis-40 items-baseline gap-3 font-bold sm:block sm:pt-3">
          <span className="block text-5xl leading-none font-extrabold tracking-tight">
            {format.dateTime(date, { day: "numeric", timeZone: "UTC" }).replace(/\D/g, "")}
          </span>
          <span>
            {format.dateTime(date, { weekday: "long", timeZone: "UTC" })}
            <span className="font-normal sm:block"> {format.dateTime(date, { month: "long", timeZone: "UTC" })}</span>
          </span>
        </h2>
        <div className="min-w-0 flex-[999_1_18rem]">
          {list.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </div>
      </section>
    );
  });
}
