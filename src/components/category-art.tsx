import type { Category } from "@/lib/categories";
import { cn } from "@/lib/cn";

/** Une image par catégorie, dessinée dans la page : rien à télécharger, belle même sans photo. */
const SHAPES: Record<Category, React.ReactNode> = {
  tech: (
    <g fill="none" stroke="currentColor" strokeWidth="26">
      <path d="M110 40L45 100l65 60M200 40l65 60-65 60" />
    </g>
  ),
  sport: (
    <g fill="none" stroke="currentColor" strokeWidth="16">
      <circle cx="85" cy="125" r="60" />
      <circle cx="230" cy="125" r="60" />
      <path d="M85 125l55-68h62l28 68" />
    </g>
  ),
  culture: (
    <>
      <path d="M20 70L155 10l135 60z" />
      <path d="M45 85h35v90H45zM138 85h35v90h-35zM230 85h35v90h-35zM20 182h270v18H20z" />
    </>
  ),
  music: (
    <>
      <circle cx="95" cy="155" r="36" />
      <circle cx="225" cy="135" r="36" />
      <path d="M113 40l148-26v121h-18V66l-112 20v69h-18z" />
    </>
  ),
  games: (
    <>
      <path d="M40 40h115v115H40z" />
      <circle cx="225" cy="130" r="55" />
    </>
  ),
  food: (
    <>
      <path d="M30 95h250c0 60-50 92-125 92S30 155 30 95z" />
      <g fill="none" stroke="currentColor" strokeWidth="14">
        <path d="M105 75q-18-25 0-50M155 75q-18-25 0-50M205 75q-18-25 0-50" />
      </g>
    </>
  ),
  nature: (
    <>
      <path d="M0 200L95 50l62 88 42-55 111 117z" />
      <circle cx="245" cy="45" r="28" />
    </>
  ),
  languages: (
    <>
      <path d="M20 25h165v100H90l-38 35v-35H20z" />
      <path d="M205 75h85v90h-28v32l-35-32h-92v-22h70z" />
    </>
  ),
  business: <path d="M30 140h55v60H30zM125 85h55v115h-55zM220 25h55v175h-55z" />,
  wellbeing: (
    <>
      <path d="M155 20q58 80 0 170-58-90 0-170z" />
      <path d="M30 95q95-5 118 97Q40 200 30 95zM280 95q-95-5-118 97 108 8 118-97z" />
    </>
  ),
  family: (
    <>
      <circle cx="85" cy="55" r="32" />
      <circle cx="225" cy="55" r="32" />
      <circle cx="155" cy="110" r="22" />
      <path d="M40 200v-60q45-70 90 0v60zM180 200v-60q45-70 90 0v60zM135 200v-40q20-30 40 0v40z" />
    </>
  ),
  volunteering: <path d="M155 192L48 92C10 40 95-15 155 52c60-67 145-12 107 40z" />,
  other: (
    <>
      <circle cx="90" cy="115" r="70" />
      <path d="M185 40h90v90h-90zM200 200l45-55 45 55z" />
    </>
  ),
};

export function CategoryArt({ category, className }: { category: Category; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 310 200"
      preserveAspectRatio="xMidYMax meet"
      fill="currentColor"
      className={cn("block h-36 w-full", className)}
    >
      {SHAPES[category]}
    </svg>
  );
}
