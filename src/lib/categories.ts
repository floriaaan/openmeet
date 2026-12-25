export const CATEGORIES = [
  "tech",
  "sport",
  "culture",
  "music",
  "games",
  "food",
  "nature",
  "languages",
  "business",
  "wellbeing",
  "family",
  "volunteering",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const isCategory = (value: unknown): value is Category => CATEGORIES.includes(value as Category);
