import { Link } from "@/i18n/navigation";

export function Logo({ size = 38 }: { size?: number }) {
  return (
    <Link href="/" className="flex min-h-12 items-center gap-2.5 text-2xl font-extrabold">
      {/* eslint-disable-next-line @next/next/no-img-element -- fichier vectoriel déjà optimal */}
      <img src="/logo.svg" alt="" width={size} height={size} />
      OpenMeet
    </Link>
  );
}
