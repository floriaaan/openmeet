import { expect, expectAccessible, test } from "./fixtures";

/** Aucun défaut grave ou critique, en clair et en sombre, sur ordinateur et sur téléphone. */
const PAGES = [
  "/",
  "/auth",
  "/auth/register",
  "/auth/forgot",
  "/auth/confirm",
  "/group/all",
  "/group/create",
  "/event/all",
  "/event/create",
  "/chat",
  "/search?q=zzzzzz",
  "/chat/new",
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
        await expectAccessible(page);
        // La page ne déborde jamais sur le côté.
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      });
    }
  });
}
