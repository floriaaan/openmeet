import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { startConversation } from "@/app/actions/chat";
import { SignInPrompt } from "@/components/auth/sign-in-prompt";
import { ContactPicker } from "@/components/chat/contact-picker";
import { PageShell } from "@/components/page-shell";
import { ActionForm } from "@/components/ui/action-form";
import { TextArea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { getPathname } from "@/i18n/navigation";
import { supabase } from "@/lib/server/supabase";
import { getViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({
  title: (await getTranslations("pages")).markup("newChat", { chat: (chunks) => chunks }),
});

export default async function NewChatPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const [pages, t, viewer, locale, { to }] = await Promise.all([
    getTranslations("pages"), getTranslations("chat"), getViewer(), getLocale(), searchParams,
  ]);
  const target = z.uuid().safeParse(to).data;
  const { data: initial } = viewer && target
    ? await (await supabase()).from("profiles").select("id, full_name, avatar_path").eq("id", target).neq("id", viewer.id)
    : { data: [] };
  return (
    <PageShell narrow title={pages.rich("newChat", { chat: (chunks) => <span className="text-chat">{chunks}</span> })}>
      {viewer ? (
        <ActionForm action={startConversation} className="flex flex-col gap-6">
          <ContactPicker
            initial={initial ?? []}
            labels={{ to: t("to"), hint: t("toHint"), none: t("noContact"), remove: t("removePerson", { name: "#" }) }}
          />
          <TextArea label={t("message")} name="message" maxLength={4000} />
          <SubmitButton tone="chat" className="self-start">{t("start")}</SubmitButton>
        </ActionForm>
      ) : (
        <SignInPrompt text={t("signInText")} next={getPathname({ href: "/chat/new", locale })} />
      )}
    </PageShell>
  );
}
