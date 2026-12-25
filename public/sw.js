// Application installable : sans connexion, une page l'explique. Aucune page ni donnée personnelle n'est gardée.
const CACHE = "openmeet-offline-1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE, "/logo.svg"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  // Efface aussi ce que l'ancienne version du site avait gardé.
  const clean = caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))));
  event.waitUntil(clean.then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
  } else if (new URL(request.url).pathname === "/logo.svg") {
    event.respondWith(fetch(request).catch(() => caches.match("/logo.svg")));
  }
});
