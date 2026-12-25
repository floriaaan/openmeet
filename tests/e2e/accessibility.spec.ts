import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Aucun défaut grave ou critique, en clair et en sombre, sur ordinateur et sur téléphone. */
const PAGES = [
  "/",
  "/auth",
  "/auth/register",
  "/group/all",
  "/group/create",
  "/event/all",
  "/event/create",
  "/chat",
  "/blog",
  "/blog/first-release",
  "/legal/privacy-policy",
  "/profile/settings",
  "/fr/cette-page-n-existe-pas",
];

const MODES = [
  { name: "clair, ordinateur", colorScheme: "light", viewport: { width: 1280, height: 800 } },
  { name: "sombre, téléphone", colorScheme: "dark", viewport: { width: 390, height: 844 } },
] as const;

for (const { name, colorScheme, viewport } of MODES) {
  test.describe(name, () => {
    test.use({ colorScheme, viewport });
    for (const url of PAGES) {
      test(`accessible : ${url}`, async ({ page }) => {
        await page.goto(url);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        const serious = violations.filter(({ impact }) => impact === "serious" || impact === "critical");
        expect(serious.map((v) => `${v.id} : ${v.nodes.map((n) => n.html).join(" | ")}`)).toEqual([]);
        // La page ne déborde jamais sur le côté.
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      });
    }
  });
}
