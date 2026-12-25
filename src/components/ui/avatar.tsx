import { cn } from "@/lib/cn";

/** Photo, ou initiales sur un aplat. Le nom est toujours écrit à côté : l'image est décorative. */
export function Avatar({ name, path, size = 40, className }: { name: string; path: string | null; size?: number; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0]?.toUpperCase()).join("");
  const box = cn("shrink-0 object-cover", className);
  if (path) {
    // eslint-disable-next-line @next/next/no-img-element -- déjà réduite à la bonne taille par le serveur
    return <img src={`/storage/v1/object/public/avatars/${path}`} alt="" width={size} height={size} loading="lazy" className={box} style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(box, "inline-flex items-center justify-center bg-ink font-bold text-page")}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials}
    </span>
  );
}
