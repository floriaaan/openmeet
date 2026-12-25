import { useLocale, useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";

export default function HomePage() {
  const t = useTranslations("home");
  const title = useTranslations("pages")("home");
  return (
    <div className="page-width">
      <section className="grid gap-4 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 bg-group-fill p-6 text-white md:p-11 lg:min-h-[31rem]">
          <h1 className="title-1">{title}</h1>
          <p className="max-w-xl text-xl">{t("intro")}</p>
          <form action={getPathname({ href: "/group/all", locale: useLocale() })} role="search" className="mt-auto flex flex-wrap items-end gap-3">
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
    </div>
  );
}
