import { getTranslations } from "next-intl/server";
import { buttonClass } from "@/components/ui/button";
import { listProviders } from "@/lib/server/providers";

export async function ProviderLinks({ next }: { next: string }) {
  const [t, providers] = await Promise.all([getTranslations("auth"), listProviders()]);
  if (providers.length === 0) return null;
  return (
    <section className="mt-8 border-t-2 border-line pt-6">
      <h2 className="title-3">{t("orWith")}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {providers.map(({ id, name }) => (
          <li key={id}>
            {/* Lien simple : l'adresse redirige vers un autre site, la navigation interne ne convient pas. */}
            <a href={`/api/auth/start?${new URLSearchParams({ provider: id, next })}`} className={buttonClass("outline", "w-full")}>
              {name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
