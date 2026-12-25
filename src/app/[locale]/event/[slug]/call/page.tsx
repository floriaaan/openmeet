import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { joinCall } from "@/app/actions/call";
import { CallRoom } from "@/components/call/call-room";
import { PageShell } from "@/components/page-shell";
import { linkClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { callAccess } from "@/lib/server/call";
import { getEvent } from "@/lib/server/queries";
import { requireViewer } from "@/lib/server/viewer";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [t, found] = [await getTranslations("pages"), await getEvent((await params).slug)];
  return { robots: "noindex", title: found ? t("call", { name: found.name }) : undefined };
}

export default async function CallPage({ params }: { params: Promise<{ slug: string }> }) {
  const viewer = await requireViewer();
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const [pages, t, access] = await Promise.all([getTranslations("pages"), getTranslations("call"), callAccess(event, viewer)]);
  return (
    <PageShell title={pages("call", { name: event.name })}>
      {access === "open" ? (
        <CallRoom
          join={joinCall.bind(null, event.slug)}
          labels={{
            join: t("join"), joining: t("joining"), intro: t("intro"), mic: t("mic"), camera: t("camera"), screen: t("screen"),
            leave: t("leave"), you: t.raw("you"), sharing: t.raw("sharing"), muted: t("muted"), people: t("people"),
            denied: t("denied"), lost: t("lost"), failed: t("failed"),
          }}
        />
      ) : (
        <p className="text-lg">{t(access)}</p>
      )}
      <Link href={`/event/${event.slug}`} className={`${linkClass} mt-8`}>{t("back")}</Link>
    </PageShell>
  );
}
