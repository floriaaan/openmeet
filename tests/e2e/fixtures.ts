import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";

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
export { expect };

/** Une date dans quelques jours, au format du champ « date et heure ». */
export const inDays = (days: number, time = "19:30") => `${new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)}T${time}`;

export async function createGroup(page: Page, name: string, isPrivate = false): Promise<string> {
  await page.goto("/group/create");
  await page.getByLabel("Group name").fill(name);
  await page.getByLabel("What do you do together?").fill("On marche, on parle.");
  await page.getByLabel("Category").selectOption("nature");
  if (isPrivate) await page.getByLabel("Private group").check();
  await page.getByRole("button", { name: "Start a group" }).click();
  await page.getByRole("heading", { level: 1, name }).waitFor();
  return new URL(page.url()).pathname;
}

export async function createEvent(page: Page, group: string, name: string, days = 5): Promise<string> {
  await page.goto(`/event/create?group=${group.split("/").pop()}`);
  await page.getByLabel("Event name").fill(name);
  await page.getByLabel("Starts").fill(inDays(days));
  await page.getByRole("button", { name: "Propose an event" }).click();
  await page.getByRole("heading", { level: 1, name }).waitFor();
  return new URL(page.url()).pathname;
}

/** Aucun défaut d'accessibilité grave ou critique. */
export async function expectAccessible(page: Page) {
  // Pendant une actualisation en direct, le titre de la page est remplacé : on attend le nouveau.
  await expect(page).toHaveTitle(/./);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = violations.filter(({ impact }) => impact === "serious" || impact === "critical");
  expect(serious.map((v) => `${v.id} : ${v.nodes.map((n) => n.html).join(" | ")}`)).toEqual([]);
}

/** Lit le dernier message arrivé dans la fausse boîte de réception, avec ses liens. */
export async function receivedMail(request: APIRequestContext, to: string) {
  const inbox = "http://127.0.0.1:8025/api/v1";
  let mail = { subject: "", links: [] as string[] };
  await expect(async () => {
    const found = await (await request.get(`${inbox}/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    const message = await (await request.get(`${inbox}/message/${found.messages[0].ID}`)).json();
    const links = message.HTML
      ? [...message.HTML.matchAll(/href="([^"]+)"/g)].map(([, link]) => link.replaceAll("&amp;", "&"))
      : message.Text.match(/https?:\S+/g);
    mail = { subject: message.Subject, links };
  }).toPass();
  return mail;
}
