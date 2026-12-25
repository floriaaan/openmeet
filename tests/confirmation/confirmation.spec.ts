import type { Page } from "@playwright/test";
import { expect, PASSWORD, receivedMail, test, uniqueEmail } from "../e2e/fixtures";

// Joué avec EMAIL_AUTOCONFIRM=false, le réglage conseillé pour un site public : voir README.
const open = async (page: Page, link: string) => {
  const { pathname, search } = new URL(link);
  await page.goto(pathname + search);
  await page.getByRole("button", { name: "Continue" }).or(page.getByRole("button", { name: "Confirm" })).click();
};

test("inscription à confirmer, puis changement d'adresse en deux liens", async ({ page, request }) => {
  const [before, after] = [uniqueEmail(), uniqueEmail()];
  await page.goto("/auth/register");
  await page.getByLabel("Name").fill("Charlie");
  await page.getByLabel("E-mail address").fill(before);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  const { links } = await receivedMail(request, before);
  await expect(page.getByRole("button", { name: "Your account" })).toHaveCount(0);

  await page.goto("/auth");
  await page.getByLabel("E-mail address").fill(before);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Confirm your address first")).toBeVisible();

  await open(page, links[0]!);
  await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();

  await page.goto("/profile/settings");
  const form = page.locator("form").filter({ has: page.getByRole("textbox", { name: "E-mail address" }) });
  await form.getByLabel("E-mail address").fill(after);
  await form.getByLabel("Current password").fill(PASSWORD);
  await form.getByRole("button").click();
  await expect(page.getByText("Open both to confirm the change")).toBeVisible();

  const mails = [await receivedMail(request, after), await receivedMail(request, before)];
  await open(page, mails[0]!.links[0]!);
  await expect(page.getByText("One link done")).toBeVisible();
  await open(page, mails[1]!.links[0]!);
  await expect(page).toHaveURL("/");
  await page.goto("/profile/settings");
  await expect(page.getByRole("main").getByText(after)).toBeVisible();
});
