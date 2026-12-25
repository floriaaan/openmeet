import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { signIn } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ProviderLinks } from "@/components/auth/provider-links";
import { ActionForm } from "@/components/ui/action-form";
import { linkClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { getPathname, Link, redirect } from "@/i18n/navigation";
import { safePath } from "@/lib/safe-path";
import { getViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("signIn") });

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const [t, pages, locale, query, viewer] = await Promise.all([
    getTranslations("auth"), getTranslations("pages"), getLocale(), searchParams, getViewer(),
  ]);
  if (viewer) redirect({ href: "/", locale });
  const next = safePath(query.next, getPathname({ href: "/", locale }));
  return (
    <AuthFrame title={pages("signIn")} intro={query.next ? t("neededForThis") : undefined}>
      {query.error && <Notice tone="error" className="mb-5">{t("providerFailed")}</Notice>}
      <ActionForm action={signIn} className="flex flex-col gap-5">
        <input type="hidden" name="next" value={next} />
        <TextField label={t("email")} name="email" type="email" autoComplete="email" required />
        <TextField label={t("password")} name="password" type="password" autoComplete="current-password" required />
        <SubmitButton>{t("signIn")}</SubmitButton>
      </ActionForm>
      <p className="mt-4 flex flex-wrap gap-x-6">
        <Link href="/auth/forgot" className={linkClass}>{t("forgot")}</Link>
        <Link href={{ pathname: "/auth/register", query: { next } }} className={linkClass}>{t("noAccount")}</Link>
      </p>
      <ProviderLinks next={next} />
    </AuthFrame>
  );
}
