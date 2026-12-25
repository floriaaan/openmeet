import { getLocale, getTranslations } from "next-intl/server";
import { EventPoster } from "@/components/events/event-cards";
import { GroupGrid } from "@/components/groups/group-tile";
import { Button, ButtonLink, linkClass } from "@/components/ui/button";
import { subscribe } from "@/app/actions/newsletter";
import { ActionForm } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { getPathname, Link } from "@/i18n/navigation";
import { canSendMail } from "@/lib/server/mail";
import { listEvents, listGroups } from "@/lib/server/queries";

export default async function HomePage() {
  const [t, pages, news, auth, locale, events, groups] = await Promise.all([
    getTranslations("home"),
    getTranslations("pages"),
    getTranslations("newsletter"),
    getTranslations("auth"),
    getLocale(),
    listEvents({ from: new Date(), size: 4 }),
    listGroups({ size: 8 }),
  ]);
  return (
    <div className="page-width pb-12">
      <section className="grid gap-4 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 bg-group-fill p-6 text-white md:p-11 lg:min-h-[31rem]">
          <h1 className="title-1">{pages("home")}</h1>
          <p className="max-w-xl text-xl">{t("intro")}</p>
          <form action={getPathname({ href: "/search", locale })} role="search" className="mt-auto flex flex-wrap items-end gap-3">
            <div className="flex-[1_1_16rem]">
              <label htmlFor="home-search" className="mb-1.5 block font-bold">
                {t("searchLabel")}
              </label>
              <input
                id="home-search"
                name="q"
                type="search"
                placeholder={t("searchPlaceholder")}
                className="min-h-14 w-full bg-white px-4 text-lg text-group-ink placeholder:text-[#4b5563]"
              />
            </div>
            <Button type="submit" className="min-h-14 bg-group-ink! text-white! text-lg">
              {t("search")}
            </Button>
          </form>
          <ButtonLink href="/group/create" tone="outline" className="self-start">
            {t("createGroup")}
          </ButtonLink>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Link href="/event/all" className="flex flex-col gap-2 bg-event-fill p-7 text-white hover:opacity-90">
            <span className="text-4xl leading-none font-extrabold">{t("eventsTitle")}</span>
            <span className="mt-auto pt-6 text-lg">{t("eventsText")}</span>
          </Link>
          <Link href="/chat" className="flex flex-col gap-2 bg-chat-fill p-7 text-chat-ink hover:opacity-90">
            <span className="text-4xl leading-none font-extrabold">{t("chatTitle")}</span>
            <span className="mt-auto pt-6 text-lg">{t("chatText")}</span>
          </Link>
        </div>
      </section>

      {events.items.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 className="title-2">{t("nextEvents")}</h2>
            <Link href="/event/all" className={linkClass}>{t("allEvents")}</Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {events.items.map((event, index) => (
              <li key={event.id}>
                <EventPoster event={event} index={index} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {groups.items.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 className="title-2">{t("someGroups")}</h2>
            <Link href="/group/all" className={linkClass}>{t("allGroups")}</Link>
          </div>
          <GroupGrid groups={groups.items} />
        </section>
      )}
      {canSendMail() && (
        <section className="mt-12 grid items-center gap-x-12 gap-y-6 bg-panel p-7 lg:grid-cols-2">
          <div>
            <h2 className="title-2">{news("title")}</h2>
            <p className="mt-2 text-lg">{news("text")}</p>
          </div>
          <ActionForm action={subscribe} className="flex flex-col gap-4">
            <TextField label={auth("email")} name="email" type="email" autoComplete="email" required />
            <SubmitButton className="self-start">{news("subscribe")}</SubmitButton>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
