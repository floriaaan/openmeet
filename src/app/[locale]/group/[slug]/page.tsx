import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { joinGroup, leaveGroup, setFavoriteGroup } from "@/app/actions/groups";
import { CategoryArt } from "@/components/category-art";
import { EventPoster, EventRow } from "@/components/events/event-cards";
import { PageShell } from "@/components/page-shell";
import { PeopleList, PersonLink } from "@/components/people";
import { ReportDialog } from "@/components/report-dialog";
import { ActionForm } from "@/components/ui/action-form";
import { ButtonLink, linkClass } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { FavoriteButton } from "@/components/ui/favorite-button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { getPathname, Link } from "@/i18n/navigation";
import type { Category } from "@/lib/categories";
import { readFilters, type SearchParams } from "@/lib/params";
import { getGroup, getTeaser, listEvents, listMembers, myPlaceIn, type Group } from "@/lib/server/queries";
import { getViewer } from "@/lib/server/viewer";

type Props = { searchParams: SearchParams; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const group = await getGroup(slug);
  if (!group) return { title: (await getTeaser(slug))?.name, robots: "noindex" };
  return { title: group.name, description: group.description.slice(0, 160), ...(group.is_private && { robots: "noindex" }) };
}

/** Au-delà, la page deviendrait trop lourde pour un téléphone. */
const ALL = 500;

export default async function GroupPage({ params, searchParams }: Props) {
  const [{ slug }, { all }] = await Promise.all([params, readFilters(searchParams)]);
  const group = await getGroup(slug);
  if (!group) return <PrivateGroup slug={slug} />;

  const viewer = await getViewer();
  const now = new Date();
  const [t, categories, format, mine, upcoming, past, members] = await Promise.all([
    getTranslations("group"),
    getTranslations("categories"),
    getFormatter(),
    viewer && myPlaceIn(group.id, viewer.id),
    listEvents({ groupId: group.id, from: now, size: all ? ALL : 12 }),
    listEvents({ groupId: group.id, to: now, past: true, size: all ? ALL : 6 }),
    viewer && listMembers(group.id, { size: all ? ALL : 48 }),
  ]);
  const showAll = <Link href={{ pathname: `/group/${group.slug}`, query: { all: "1" } }} scroll={false} className={`${linkClass} mt-4`}>{t("showAll")}</Link>;
  return (
    <div className="page-width pb-12">
      <section className="grid bg-group-fill text-white lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex flex-col items-start gap-5 p-6 md:p-11">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
            <span>{categories(group.category_id as Category)}</span>
            {group.location_label && <span>{group.location_label}</span>}
            {group.is_private && (
              <span className="flex items-center gap-1.5">
                <Icon name="lock" size={18} />
                {t("privateLabel")}
              </span>
            )}
          </p>
          <h1 className="title-1">{group.name}</h1>
          <p className="text-xl font-semibold">{t("members", { count: group.member_count })}</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-4">
            <Membership group={group} signedIn={viewer !== null} mine={mine} />
          </div>
        </div>
        <CategoryArt category={group.category_id as Category} className="h-40 self-end text-group-mid lg:h-full lg:max-h-96" />
      </section>

      <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="title-2">{t("upcoming")}</h2>
              {mine?.isOrganizer && (
                <ButtonLink href={{ pathname: "/event/create", query: { group: group.slug } }} tone="event">{t("addEvent")}</ButtonLink>
              )}
            </div>
            {upcoming.items.length === 0 && <p className="bg-panel p-6">{t("noUpcoming")}</p>}
            <ul className="grid gap-4 sm:grid-cols-2">
              {upcoming.items.map((event, index) => (
                <li key={event.id}>
                  <EventPoster event={event} index={index} />
                </li>
              ))}
            </ul>
            {!all && upcoming.hasMore && showAll}
          </section>
          {past.items.length > 0 && (
            <section className="mt-10">
              <h2 className="title-2 mb-4">{t("past")}</h2>
              {past.items.map((event) => (
                <EventRow key={event.id} event={event} withDate />
              ))}
              {!all && past.hasMore && showAll}
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-10">
          <section>
            <h2 className="title-3 mb-3">{t("about")}</h2>
            <p className="whitespace-pre-line">{group.description}</p>
            {group.tags.length > 0 && <p className="mt-4 font-semibold text-group">{group.tags.join(", ")}</p>}
            <p className="mt-4 text-muted">
              {t("since", { date: format.dateTime(new Date(group.created_at), { dateStyle: "long" }) })}
            </p>
          </section>
          <section>
            <h2 className="title-3 mb-3">{t("owner")}</h2>
            <PersonLink person={group.owner} />
          </section>
          <section>
            <h2 className="title-3 mb-3">{t("membersTitle")}</h2>
            {members ? (
              <>
                <PeopleList people={members.items.map(({ person, role }) => ({ ...person, note: role === "organizer" ? t("organizer") : undefined }))} />
                {!all && members.hasMore && showAll}
              </>
            ) : (
              <p>{t("membersHidden")}</p>
            )}
          </section>
          {viewer && (
            <div>
              <ReportDialog target={{ group_id: group.id }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type Mine = Awaited<ReturnType<typeof myPlaceIn>> | null;

async function Membership({ group, signedIn, mine }: { group: Group; signedIn: boolean; mine: Mine }) {
  const [t, locale] = await Promise.all([getTranslations("group"), getLocale()]);
  if (!signedIn || !mine) {
    const next = getPathname({ href: `/group/${group.slug}`, locale });
    return <ButtonLink href={{ pathname: "/auth", query: { next } }} tone="white">{t("signInToJoin")}</ButtonLink>;
  }
  return (
    <>
      {!mine.isMember && (
        <ActionForm action={joinGroup.bind(null, group.slug)}>
          <SubmitButton tone="white">{t("join")}</SubmitButton>
        </ActionForm>
      )}
      {mine.isOrganizer && <ButtonLink href={`/group/${group.slug}/settings`} tone="white">{t("manage")}</ButtonLink>}
      <FavoriteButton active={mine.isFavorite} action={setFavoriteGroup.bind(null, group.id, !mine.isFavorite)} />
      {mine.isMember && !mine.isOrganizer && (
        <ConfirmDelete action={leaveGroup.bind(null, group.id)} title={t("leave")} text={t("leaveText")} confirm={t("leave")} />
      )}
    </>
  );
}

/** Sans accès, seul le nom est visible, et seulement avec l'adresse exacte. */
async function PrivateGroup({ slug }: { slug: string }) {
  const [t, locale, teaser, viewer] = await Promise.all([getTranslations("group"), getLocale(), getTeaser(slug), getViewer()]);
  if (!teaser) notFound();
  return (
    <PageShell narrow title={teaser.name} intro={t("teaser")}>
      {!viewer ? (
        <ButtonLink href={{ pathname: "/auth", query: { next: getPathname({ href: `/group/${slug}`, locale }) } }}>
          {t("signInToJoin")}
        </ButtonLink>
      ) : teaser.my_status === "pending" ? (
        <Notice>{t("pending")}</Notice>
      ) : (
        <ActionForm action={joinGroup.bind(null, slug)}>
          <SubmitButton tone="group">{t("askToJoin")}</SubmitButton>
        </ActionForm>
      )}
    </PageShell>
  );
}
