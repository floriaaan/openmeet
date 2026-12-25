import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { confirmEmailLink } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton } from "@/components/ui/submit-button";

// L'adresse contient un code à usage unique : elle ne doit pas partir vers un autre site.
export const metadata: Metadata = { referrer: "no-referrer", robots: "noindex" };

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const [t, { token_hash, type }] = await Promise.all([getTranslations("auth"), searchParams]);
  const recovery = type === "recovery";
  return (
    <AuthFrame title={t(recovery ? "confirmResetTitle" : "confirmTitle")}>
      <ActionForm action={confirmEmailLink} className="flex flex-col items-start gap-5">
        <input type="hidden" name="token_hash" value={token_hash ?? ""} />
        <input type="hidden" name="type" value={type ?? ""} />
        <SubmitButton>{t(recovery ? "confirmReset" : "confirm")}</SubmitButton>
      </ActionForm>
    </AuthFrame>
  );
}
