import { randomUUID } from "node:crypto";
import { test as base, type Page } from "@playwright/test";

export const PASSWORD = "un mot de passe solide";
export const uniqueEmail = () => `${randomUUID()}@test.invalid`;
const randomIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 254) + 1).join(".")}`;

/** Chaque visiteur de test a sa propre adresse IP, comme de vraies personnes. */
export const test = base.extend<{ signedUp: (name: string) => Promise<Page> }>({
  extraHTTPHeaders: async ({}, use) => use({ "x-client-ip": randomIp() }),
  /** Ouvre un nouveau navigateur, y crée un compte et le renvoie connecté. */
  signedUp: async ({ browser }, use) => {
    const pages: Page[] = [];
    await use(async (name) => {
      const context = await browser.newContext({ extraHTTPHeaders: { "x-client-ip": randomIp() } });
      const page = await context.newPage();
      pages.push(page);
      await page.goto("/auth/register");
      await page.getByLabel("Name").fill(name);
      await page.getByLabel("E-mail address").fill(uniqueEmail());
      await page.getByLabel("Password").fill(PASSWORD);
      await page.getByRole("button", { name: "Create my account" }).click();
      await page.getByRole("button", { name: "Your account" }).waitFor();
      return page;
    });
    await Promise.all(pages.map((page) => page.context().close()));
  },
});
export { expect } from "@playwright/test";
