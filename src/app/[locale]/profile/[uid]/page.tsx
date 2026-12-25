import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { GroupGrid } from "@/components/groups/group-tile";
import { ReportDialog } from "@/components/report-dialog";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { getProfile, myGroups } from "@/lib/server/queries";
import { getViewer } from "@/lib/server/viewer";

type Props = { params: Promise<{ uid: string }> };

const read = async ({ params }: Props) => {
  const id = z.uuid().safeParse((await params).uid).data;
  return id ? getProfile(id) : null;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await read(props))?.full_name, robots: "noindex" };
}

export default async function ProfilePage(props: Props) {
  const profile = await read(props);
  if (!profile) notFound();
  const viewer = await getViewer();
  const isMe = viewer?.id === profile.id;
  const [t, chat, format, theirs, mine] = await Promise.all([
    getTranslations("profile"),
    getTranslations("chat"),
    getFormatter(),
    viewer ? myGroups(profile.id) : [],
    viewer && !isMe ? myGroups(viewer.id) : [],
  ]);
  const shared = theirs.some(({ group }) => mine.some((row) => row.group.id === group.id));
  return (
    <div className="page-width py-8 md:py-12">
      <div className="flex flex-wrap items-center gap-6">
        <Avatar name={profile.full_name} path={profile.avatar_path} size={128} />
        <div className="min-w-0">
          <h1 className="title-1">{profile.full_name}</h1>
          <p className="mt-2 text-muted">
            {t("since", { date: format.dateTime(new Date(profile.created_at), { month: "long", year: "numeric" }) })}
          </p>
        </div>
      </div>
      {profile.bio && <p className="mt-8 max-w-prose text-lg whitespace-pre-line">{profile.bio}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        {isMe && <ButtonLink href="/profile/settings">{t("edit")}</ButtonLink>}
        {shared && <ButtonLink href={{ pathname: "/chat/new", query: { to: profile.id } }} tone="chat">{chat("write")}</ButtonLink>}
        {viewer && !isMe && <ReportDialog target={{ reported_user_id: profile.id }} />}
      </div>
      <section className="mt-12">
        <h2 className="title-2 mb-5">{t("groups")}</h2>
        {!viewer ? <p>{t("signIn")}</p> : theirs.length === 0 ? <p>{t("noGroups")}</p> : <GroupGrid groups={theirs.map(({ group }) => group)} />}
      </section>
    </div>
  );
}
