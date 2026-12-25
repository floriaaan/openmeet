import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageShell } from "@/components/page-shell";
import { ReportForm } from "@/components/report-dialog";
import { linkClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { supabase } from "@/lib/server/supabase";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({
  robots: "noindex",
  title: (await getTranslations("report"))("title"),
});

const address = z.object({ id: z.uuid(), message: z.coerce.number().int().positive() });

export default async function ReportMessagePage({ params }: { params: Promise<{ id: string; message: string }> }) {
  await requireViewer();
  const { data: target } = address.safeParse(await params);
  if (!target) notFound();
  const [t, chat, { data: message }] = await Promise.all([
    getTranslations("report"),
    getTranslations("chat"),
    (await supabase()).from("messages").select("content").eq("conversation_id", target.id).eq("id", target.message).maybeSingle(),
  ]);
  if (!message) notFound();
  return (
    <PageShell narrow title={t("title")}>
      <blockquote className="mb-8 bg-panel p-4 whitespace-pre-wrap">{message.content}</blockquote>
      <ReportForm target={{ message_id: target.message }} />
      <Link href={`/chat/${target.id}`} className={`${linkClass} mt-6`}>{chat("back")}</Link>
    </PageShell>
  );
}
