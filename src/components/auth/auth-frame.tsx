import type { ReactNode } from "react";

/** Écran de connexion : l'aplat vert et le logo à gauche, le formulaire à droite. */
export function AuthFrame({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="page-width grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-14">
      <div className="flex items-center justify-center bg-group-soft p-6 md:min-h-[34rem] md:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element -- fichier vectoriel déjà optimal */}
        <img src="/logo.svg" alt="OpenMeet" width={240} height={240} className="h-24 w-auto md:h-60" />
      </div>
      <div className="max-w-xl md:py-8">
        <h1 className="title-2">{title}</h1>
        {intro && <p className="mt-3 text-lg">{intro}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
