/** Vrai si le français est la langue préférée parmi celles que le site propose. */
export function prefersFrench(acceptLanguage: string | null): boolean {
  if (!acceptLanguage) return false;
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().toLowerCase().split(";");
      const quality = params.find((param) => param.trim().startsWith("q="));
      return { language: tag.split("-")[0], q: quality ? Number(quality.trim().slice(2)) : 1, index };
    })
    .filter(({ language, q }) => (language === "fr" || language === "en") && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked[0]?.language === "fr";
}
