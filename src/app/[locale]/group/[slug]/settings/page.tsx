import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { acceptMember, createInvite, deleteGroup, removeMember, revokeInvites, setMemberRole, updateGroup } from "@/app/actions/groups";
import { GroupForm } from "@/components/groups/group-form";
import { PageShell } from "@/components/page-shell";
import { PersonLink } from "@/components/people";
import { ActionForm } from "@/components/ui/action-form";
import { linkClass } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { SubmitButton } from "@/components/ui/submit-button";
import { Link } from "@/i18n/navigation";
import { getGroup, listMembers, myPlaceIn } from "@/lib/server/queries";
import { requireViewer } from "@/lib/server/viewer";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [t, found] = [await getTranslations("group"), await getGroup((await params).slug)];
  return { robots: "noindex", title: found ? t("settingsTitle", { name: found.name }) : undefined };
}

export default async function GroupSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const viewer = await requireViewer();
  const group = await getGroup((await params).slug);
  if (!group) notFound();
  const mine = await myPlaceIn(group.id, viewer.id);
  if (!mine.isOrganizer && !viewer.isAdmin) notFound();
  const [t, requests, members] = await Promise.all([
    getTranslations("group"),
    listMembers(group.id, { status: "pending", size: 100 }),
    listMembers(group.id, { size: 200 }),
  ]);
  const canDelete = group.owner_id === viewer.id || viewer.isAdmin;

  return (
    <PageShell title={t("settingsTitle", { name: group.name })}>
      <Link href={`/group/${group.slug}`} className={`${linkClass} -mt-4 mb-6`}>{group.name}</Link>
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className="title-2 mb-5">{t("details")}</h2>
          <GroupForm action={updateGroup.bind(null, group.id)} group={group} />
        </section>
        <div className="flex min-w-0 flex-col gap-12">
          {mine.isOrganizer && (
            <>
              <section>
                <h2 className="title-2 mb-4">{t("requests")}</h2>
                {requests.items.length === 0 && <p>{t("noRequests")}</p>}
                {requests.items.map(({ person }) => (
                  <Row key={person.id} person={person}>
                    <ActionForm action={acceptMember.bind(null, group.id, person.id)}>
                      <SubmitButton tone="group">{t("accept")}</SubmitButton>
                    </ActionForm>
                    <ActionForm action={removeMember.bind(null, group.id, person.id)}>
                      <SubmitButton tone="outline">{t("refuse")}</SubmitButton>
                    </ActionForm>
                  </Row>
                ))}
              </section>
              <section>
                <h2 className="title-2 mb-4">{t("invite")}</h2>
                <p className="mb-4">{t("inviteText")}</p>
                <ActionForm action={createInvite.bind(null, group.id)} className="flex flex-col items-start gap-4 break-all">
                  <SubmitButton tone="outline">{t("inviteCreate")}</SubmitButton>
                </ActionForm>
                <ActionForm action={revokeInvites.bind(null, group.id)} className="mt-4 flex flex-col items-start gap-4">
                  <SubmitButton tone="outline">{t("inviteRevoke")}</SubmitButton>
                </ActionForm>
              </section>
              <section>
                <h2 className="title-2 mb-4">{t("membersTitle")}</h2>
                {members.items.map(({ person, role }) => {
                  const isOwner = person.id === group.owner_id;
                  const organizer = role === "organizer";
                  return (
                    <Row key={person.id} person={person} note={t(isOwner ? "ownerRole" : organizer ? "organizer" : "member")}>
                      {!isOwner && (
                        <>
                          <ActionForm action={setMemberRole.bind(null, group.id, person.id, organizer ? "member" : "organizer")}>
                            <SubmitButton tone="outline">{t(organizer ? "makeMember" : "makeOrganizer")}</SubmitButton>
                          </ActionForm>
                          <ConfirmDelete
                            action={removeMember.bind(null, group.id, person.id)}
                            title={t("remove")}
                            text={t("removeText", { name: person.full_name })}
                            confirm={t("remove")}
                          />
                        </>
                      )}
                    </Row>
                  );
                })}
              </section>
            </>
          )}
          {canDelete && (
            <section>
              <h2 className="title-2 mb-4">{t("deleteTitle")}</h2>
              <p className="mb-4">{t("deleteText")}</p>
              <ConfirmDelete action={deleteGroup.bind(null, group.id)} title={t("deleteTitle")} text={t("deleteText")} />
            </section>
          )}
        </div>
      </div>
    </PageShell>
  );
}

type Person = Parameters<typeof PersonLink>[0]["person"];

function Row({ person, note, children }: { person: Person; note?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t-2 border-line py-3">
      <div className="mr-auto min-w-0">
        <PersonLink person={person} note={note} />
      </div>
      {children}
    </div>
  );
}
