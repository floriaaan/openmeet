import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";

/** À la place d'un formulaire réservé aux comptes : explique, et ramène ici après la connexion. */
export async function SignInPrompt({ text, next }: { text: string; next: string }) {
  const t = await getTranslations("auth");
  return (
    <div className="flex max-w-xl flex-col gap-6 bg-panel p-6 md:p-8">
      <p className="text-xl">{text}</p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href={{ pathname: "/auth", query: { next } }}>{t("signIn")}</ButtonLink>
        <ButtonLink href={{ pathname: "/auth/register", query: { next } }} tone="outline">
          {t("noAccount")}
        </ButtonLink>
      </div>
    </div>
  );
}
