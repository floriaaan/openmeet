import { createHash } from "node:crypto";
import { expect, test, type Locator } from "@playwright/test";

/**
 * Ce que le propriétaire a demandé de ne pas bouger : adresses, logo, nom, couleurs.
 * Joué sur l'ancien site (Next 12) avant la refonte, puis à chaque modification.
 * Les adresses /test/* sont volontairement absentes : leur retrait a été demandé.
 */
const ADDRESSES = [
  "/",
  "/auth",
  "/auth/register",
  "/blog",
  "/blog/latest",
  "/chat",
  "/chat/new",
  "/event/all",
  "/event/create",
  "/group/all",
  "/group/create",
  "/group/settings",
  "/legal/privacy-policy",
  "/profile/settings",
  "/tools/newsletter/verifyEmail",
  "/admin",
  "/admin/security",
  "/admin/settings",
  "/admin/themes",
];

for (const prefix of ["", "/fr"]) {
  for (const address of ADDRESSES) {
    const url = prefix + (prefix && address === "/" ? "" : address);
    test(`adresse valable : ${url}`, async ({ request }) => {
      const response = await request.get(url);
      expect(response.status()).toBe(200);
      // Une page réservée mène à la connexion, puis revient ici ; les autres s'affichent directement.
      const { pathname, searchParams } = new URL(response.url());
      const reserved = /^\/(chat|group\/settings|profile\/settings|admin.*)$/.test(address);
      expect(reserved ? searchParams.get("next") : pathname).toBe(address === "/blog/latest" ? pathname : url);
      const title = (await response.text()).match(/<title>([^<]*)/)?.[1];
      if (address !== "/") expect(title).toMatch(/. - OpenMeet$/);
    });
  }
}

test("adresse valable : /blog/first-release", async ({ request }) => {
  expect((await request.get("/blog/first-release")).status()).toBe(200);
});

test.describe("navigateur en français", () => {
  test.use({ locale: "fr-FR" });
  test("l'accueil s'ouvre en français, et l'anglais reste accessible", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/fr");
    await page.getByRole("contentinfo").getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.goto("/group/all");
    await page.getByRole("banner").getByRole("link", { name: "OpenMeet" }).first().click();
    await expect(page).toHaveURL("/");
  });
});

test("une adresse inconnue répond 404", async ({ request }) => {
  expect((await request.get("/cette-page-n-existe-pas")).status()).toBe(404);
});

test("le logo est le fichier d'origine", async ({ request }) => {
  const response = await request.get("/logo.svg");
  expect(response.status()).toBe(200);
  expect(createHash("sha256").update(await response.body()).digest("hex")).toBe(
    "6eaf5fe01a9511435c8b443004f847bf10bc940dbd9b837b37e1df3109ff9348",
  );
});

test("le nom et le logo OpenMeet sont affichés", async ({ page, request }) => {
  await page.goto("/auth");
  await expect(page.locator('img[src*="logo.svg"]').first()).toBeVisible();
  expect((await (await request.get("/manifest.json")).json()).name).toBe("OpenMeet");
});

/** Teinte (0-360) de la couleur de texte réellement affichée. */
async function hueOf(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.fillStyle = getComputedStyle(element).color;
    context.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = [...context.getImageData(0, 0, 1, 1).data].map((v) => v / 255);
    const max = Math.max(r, g, b);
    const delta = max - Math.min(r, g, b);
    if (delta === 0) return -1;
    const sector =
      max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    return sector * 60;
  });
}

// La nuance peut foncer pour rester lisible ; la teinte, elle, ne change pas.
const COLOURS = [
  { name: "groupes en vert", url: "/group/create", text: /^group$/, min: 130, max: 165 },
  { name: "événements en violet", url: "/event/create", text: /^event$/, min: 255, max: 290 },
  { name: "discussion en jaune", url: "/chat/new", text: /^New chat$/, min: 30, max: 60 },
];

for (const { name, url, text, min, max } of COLOURS) {
  test(`couleur conservée : ${name}`, async ({ page }) => {
    await page.goto(url);
    const hue = await hueOf(page.getByText(text).first());
    expect(hue).toBeGreaterThanOrEqual(min);
    expect(hue).toBeLessThanOrEqual(max);
  });
}
