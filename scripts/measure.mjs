// Mesures P1 à P3 de STANDARDS.md. Usage : node scripts/measure.mjs <adresse du site> <chemin>…
// 7 essais par page, navigateur neuf à chaque essai, mobile simulé et ralenti. Affiche la valeur du milieu.
// Tout hôte autre que le site local est bloqué : aucun service réel n'est contacté.
import { chromium, devices } from "@playwright/test";

const base = process.argv[2];
const paths = process.argv.slice(3);
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

const browser = await chromium.launch();
for (const p of paths) {
  const runs = [];
  for (let i = 0; i < 7; i++) {
    const ctx = await browser.newContext({ ...devices["Pixel 5"], serviceWorkers: "block" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 100)));
    const host = new URL(base).host;
    await page.route("**/*", (r) =>
      new URL(r.request().url()).host === host || r.request().url().startsWith("data:")
        ? r.continue() : r.abort());
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const byId = {}; let total = 0, js = 0, reqs = 0;
    cdp.on("Network.responseReceived", (e) => { byId[e.requestId] = e.type; reqs++; });
    cdp.on("Network.loadingFinished", (e) => {
      total += e.encodedDataLength;
      if (byId[e.requestId] === "Script") js += e.encodedDataLength;
    });
    await page.addInitScript(() => {
      window.__lcp = 0; window.__cls = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = e.startTime)))
        .observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; }))
        .observe({ type: "layout-shift", buffered: true });
    });
    const resp = await page.goto(base + p, { waitUntil: "load", timeout: 40000 });
    await page.waitForTimeout(2500);
    const m = await page.evaluate(() => ({
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
      lcp: window.__lcp, cls: window.__cls,
      load: performance.getEntriesByType("navigation")[0].loadEventEnd }));
    runs.push({ ...m, total, js, reqs, status: resp.status(), errors });
    await ctx.close();
  }
  const k = (f) => med(runs.map((r) => r[f]));
  console.log(JSON.stringify({ page: p, status: runs[0].status, fcp_ms: Math.round(k("fcp")), lcp_ms: Math.round(k("lcp")),
    lcp_essais: runs.map((r) => Math.round(r.lcp)), load_ms: Math.round(k("load")), cls: +k("cls").toFixed(3),
    js_ko: Math.round(k("js") / 1024), total_ko: Math.round(k("total") / 1024), requetes: k("reqs"),
    erreurs: [...new Set(runs.flatMap((r) => r.errors))].slice(0, 3) }));
}
await browser.close();
