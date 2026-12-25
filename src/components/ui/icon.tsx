import type { SVGProps } from "react";

const PATHS = {
  home: "M4 11l8-7 8 7v9H4z",
  groups: "M8 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6M16 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 19c0-3 2-5 5-5s5 2 5 5M14 14.500c4-1 7 1 7 4.500",
  events: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12M15.500 15.500L20 20",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 20c0-4 3-6 8-6s8 2 8 6",
  pin: "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5",
  lock: "M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3",
  star: "M12 4l2.500 5.500 6 .6-4.500 4 1.300 5.900L12 17l-5.300 3 1.300-5.900-4.500-4 6-.6z",
  flag: "M5 21V4h13l-3 4 3 4H5",
  video: "M3 7h12v10H3zM15 11l6-3v8l-6-3",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, ...props }: SVGProps<SVGSVGElement> & { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      {...props}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
