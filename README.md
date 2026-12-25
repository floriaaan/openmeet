<p align="center"><img src="public/logo.svg" width="150"></p>

<!-- <p align="center">
<a href="https://github.com/floriaaan/openmeet"><img src="https://badgen.net/github/status/floriaaan/openmeet" alt="Build Status"></a>
<a href="https://github.com/floriaaan/openmeet"><img src="https://badgen.net/github/stars/floriaaan/openmeet" alt="Stargazers"></a>
<a href="https://github.com/floriaaan/openmeet"><img src="https://badgen.net/github/forks/floriaaan/openmeet" alt="Forks"></a>
<a href="https://github.com/floriaaan/openmeet"><img src="https://badgen.net/github/release/floriaaan/openmeet" alt="Latest Release"></a>
</p> -->


## About OpenMeet

OpenMeet is a tool for creating groups and events around a well-defined theme, all in an open-source and free development context.

OpenMeet is accessible and powerful.   
We are developing OpenMeet in order to offer a free and open-source alternative to the Meetup application.


## Install on your own server

You need Docker with Compose, a domain name, and a reverse proxy that handles HTTPS. Everything uses about 1 GB of memory at rest: plan for a server with at least 2 GB.

```sh
git clone https://github.com/floriaaan/openmeet.git && cd openmeet
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/w" -w /w node:22-alpine node scripts/init-env.mjs
# Edit .env: set SITE_URL, ADMIN_EMAIL and the SMTP settings
docker compose up -d --build
```

- Point your reverse proxy to `127.0.0.1:8080`. It must forward `Host`, `X-Forwarded-For`, `X-Forwarded-Proto` and WebSocket connections.
- Video calls need two more open ports in the firewall: `7881/tcp` and `7882/udp`. Sound and images go straight to them, without the reverse proxy. If the server is on a local network without a public address, set `LIVEKIT_EXTERNAL_IP=false` in `.env`.
- Sign up with the address in `ADMIN_EMAIL`, then run `docker compose up -d` again: this account becomes the first admin. Do it before opening the site to others. Once there is an admin, this setting does nothing: manage admins in the site.
- Sign-in with Google, Facebook, X, Microsoft or your own OpenID Connect server (Keycloak, Authentik) is set up in `.env`. The address to declare to each provider is `<SITE_URL>/auth/v1/callback`. These buttons only appear when `EMAIL_AUTOCONFIRM=false`: with unverified addresses, somebody could sign up with your address and share your account.
- Back up with `sh scripts/backup.sh /path/to/folder`: accounts and content, files, and `.env`. The folder holds private data and keys: keep it safe, and on another machine.
- Restore with `sh scripts/restore.sh /path/to/folder`. It **replaces all current data**. On a new server, first copy the `env` file of the backup to `.env` and run `docker compose up -d --build`.
- Update with `git pull && docker compose up -d --build && docker compose restart gateway`. The database is migrated at startup, and the restart loads the new gateway rules.
- `docker compose --profile studio up -d` starts a database console on `127.0.0.1:3001`. It has full access: never expose it.

## Development

```sh
yarn install
node scripts/init-env.mjs
docker compose -p openmeet-test -f docker-compose.yml -f docker-compose.test.yml up -d --wait db auth rest realtime storage gateway meilisearch mailpit livekit
docker compose -p openmeet-test -f docker-compose.yml -f docker-compose.test.yml run --rm migrate
yarn test                                         # rules and database rights
yarn build && npx playwright test                 # in a browser, against the test database
docker exec -i openmeet-test-db-1 psql -U postgres < scripts/demo-data.sql   # optional: fictitious groups and events
```

Never load `demo-data.sql` into a real site.

See [STANDARDS.md](STANDARDS.md) for the quality, security and performance targets.

## OpenMeet Sponsors

We would like to extend our thanks to the following sponsors for funding OpenMeet development. If you are interested in becoming a sponsor, please visit the OpenMeet [Patreon page](https://patreon.com/).

- **[CESI Rouen](https://ecole-alternance.cesi.fr/)**


## Contributing

Thank you for considering contributing to the OpenMeet project!   
Please feel free to open issues, ask pull requests and contribute to the project.

## Code of Conduct

In order to ensure that the OpenMeet community is welcoming to all, please review and abide by the Code of Conduct.

## Security Vulnerabilities

If you discover a security vulnerability within OpenMeet, please open an issue ticket in our Github repository. All security vulnerabilities will be promptly addressed.

## License

The OpenMeet project is open-sourced software licensed under the [GNU GPL license].
