import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { signUp } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ProviderLinks } from "@/components/auth/provider-links";
import { ActionForm } from "@/components/ui/action-form";
import { linkClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { getPathname, Link, redirect } from "@/i18n/navigation";
import { safePath } from "@/lib/safe-path";
import { getViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("register") });

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [t, pages, locale, query, viewer] = await Promise.all([
    getTranslations("auth"), getTranslations("pages"), getLocale(), searchParams, getViewer(),
  ]);
  if (viewer) redirect({ href: "/", locale });
  const next = safePath(query.next, getPathname({ href: "/", locale }));
  return (
    <AuthFrame title={pages("register")}>
      <ActionForm action={signUp} className="flex flex-col gap-5">
        <input type="hidden" name="next" value={next} />
        <TextField label={t("name")} hint={t("nameHint")} name="full_name" autoComplete="name" required />
        <TextField label={t("email")} hint={t("emailHint")} name="email" type="email" autoComplete="email" required />
        <TextField label={t("password")} hint={t("passwordHint")} name="password" type="password" autoComplete="new-password" required />
        <SubmitButton>{t("register")}</SubmitButton>
      </ActionForm>
      <p className="mt-4 flex flex-wrap gap-x-6">
        <Link href={{ pathname: "/auth", query: { next } }} className={linkClass}>{t("haveAccount")}</Link>
        <Link href="/legal/privacy-policy" className={linkClass}>{t("privacy")}</Link>
      </p>
      <ProviderLinks next={next} />
    </AuthFrame>
  );
}
