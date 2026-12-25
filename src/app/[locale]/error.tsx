"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Textes écrits ici : une page d'erreur ne doit dépendre de rien qui puisse être en panne.
const TEXTS = {
  en: { title: "Something went wrong", text: "The problem is on our side. Please try again in a moment.", retry: "Try again" },
  fr: { title: "Quelque chose n’a pas marché", text: "Le problème vient de chez nous. Réessayez dans un instant.", retry: "Réessayer" },
};

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = TEXTS[useLocale() === "fr" ? "fr" : "en"];
  useEffect(() => console.error(error), [error]);
  return (
    <div className="page-width py-12" role="alert">
      <h1 className="title-1">{t.title}</h1>
      <p className="mt-4 mb-8 text-lg">{t.text}</p>
      <Button onClick={reset}>{t.retry}</Button>
    </div>
  );
}
