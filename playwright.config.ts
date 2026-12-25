import { defineConfig, devices } from "@playwright/test";

// BASE_URL permet de rejouer les mêmes tests sur une autre version du site.
export default defineConfig({
  // Second jeu, joué quand le service de connexion exige des adresses confirmées.
  testDir: process.env.EMAIL_AUTOCONFIRM === "false" ? "./tests/confirmation" : "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  timeout: 20_000,
  use: {
    actionTimeout: 5_000,
    navigationTimeout: 10_000,
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "off",
  },
  // Sans BASE_URL, les tests démarrent eux-mêmes le dernier build, relié à la base jetable.
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "node scripts/test-server.mjs", url: "http://localhost:3000/api/health", reuseExistingServer: !process.env.CI },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
