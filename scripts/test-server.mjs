// Sert le dernier build sur le port 3000, relié à la base jetable de docker-compose.test.yml.
import { cpSync } from "node:fs";
import { createServer, request as httpRequest } from "node:http";
import { connect } from "node:net";

process.loadEnvFile(".env");
for (const [from, to] of [
  [".next/static", ".next/standalone/.next/static"],
  ["public", ".next/standalone/public"],
])
  cpSync(from, to, { recursive: true });

Object.assign(process.env, {
  NODE_ENV: "production",
  PORT: "3002",
  // Comme dans l’image Docker : avec une autre valeur, Next prend ses propres réécritures pour des adresses extérieures.
  HOSTNAME: "0.0.0.0",
  SITE_URL: "http://localhost:3000",
  SUPABASE_INTERNAL_URL: "http://127.0.0.1:8001",
  SUPABASE_ANON_KEY: process.env.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SERVICE_ROLE_KEY,
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: "1025",
  MEILI_URL: "http://127.0.0.1:7700",
  NOMINATIM_URL: "http://127.0.0.1:3999",
  MEETUP_ORIGIN: "http://127.0.0.1:3998",
});

// Faux service d'adresses : les tests ne dépendent pas d'un site extérieur.
createServer((request, response) => {
  const query = new URL(request.url, "http://localhost").searchParams.get("q") ?? "";
  const found = query.includes("introuvable") ? [] : [{ display_name: `${query}, Le Mans, France`, lat: "48.0061", lon: "0.1996" }];
  response.setHeader("content-type", "application/json").end(JSON.stringify(found));
}).listen(3999, "127.0.0.1");
// Faux Meetup : une page d'événement, une page de groupe, et une redirection vers un autre site.
createServer((request, response) => {
  const card = request.url.includes("/events/")
    ? {
        "@type": "Event", name: "Rando &amp; pique-nique", description: "On part du port.",
        startDate: "2030-05-04T10:00:00+02:00", endDate: "2030-05-04T16:00:00+02:00",
        location: { "@type": "Place", name: "Le port", address: { addressLocality: "Le Mans", addressCountry: "FR" }, geo: { latitude: 48, longitude: 0.2 } },
      }
    : { "@type": "Organization", name: "Marcheurs du dimanche", description: "Des balades faciles." };
  if (request.url.startsWith("/piege")) return response.writeHead(302, { location: "http://127.0.0.1:8001/rest/v1/" }).end();
  response.setHeader("content-type", "text/html").end(`<script type="application/ld+json">${JSON.stringify(card)}</script>`);
}).listen(3998, "127.0.0.1");
// Comme la passerelle en production : fichiers publics et messages en direct sur la même adresse que le site.
const GATEWAY = 8090;
const portOf = (url) => (/^\/(storage\/v1|realtime\/v1|livekit)\//.test(url) ? GATEWAY : 3002);
createServer((request, response) => {
  const forward = httpRequest(
    { host: "127.0.0.1", port: portOf(request.url), path: request.url, method: request.method, headers: request.headers },
    (answer) => {
      response.writeHead(answer.statusCode, answer.rawHeaders);
      answer.pipe(response);
    },
  );
  forward.on("error", () => response.writeHead(502).end());
  request.pipe(forward);
})
  .on("upgrade", (request, socket, head) => {
    const upstream = connect(portOf(request.url), "127.0.0.1", () => {
      const headers = request.rawHeaders.reduce((all, value, index) => all + value + (index % 2 ? "\r\n" : ": "), "");
      upstream.write(`${request.method} ${request.url} HTTP/1.1\r\n${headers}\r\n`);
      upstream.write(head);
      socket.pipe(upstream).pipe(socket);
    });
    upstream.on("error", () => socket.destroy());
    socket.on("error", () => upstream.destroy());
  })
  .listen(3000);
await import("../.next/standalone/server.js");
