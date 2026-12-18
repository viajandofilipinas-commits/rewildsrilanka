# Self-hosted production deployment

This branch runs the Vite frontend and the Express API on one Node.js service. SQLite,
WhatsApp QR credentials, and any local-upload fallback live on a persistent Docker
volume. New image uploads use Cloudflare R2.

## Requirements

- Linux server with Docker Engine and the Compose plugin
- Node.js 22 LTS image support (the Dockerfile uses `node:22-bookworm-slim`)
- At least 1 vCPU, 512 MB RAM, and 1-2 GB persistent disk
- A DNS name pointing to the server and inbound TCP ports 80 and 443

Caddy terminates HTTPS and proxies to the private Express port 3000. No separate
database server is required.

## Configure

1. Copy `.env.production.example` to `.env.production`; keep the copy out of Git.
2. Set `DOMAIN`, `CLIENT_URL`, a unique `ADMIN_PASSWORD`, and a strong `AUTH_SECRET`.
   Generate a secret with `openssl rand -hex 32`.
3. Create a Cloudflare R2 bucket and an API token scoped to that bucket with object
   read/write permissions. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
   `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`.
4. Attach a public custom domain to the R2 bucket and set `R2_PUBLIC_BASE_URL` to its
   HTTPS origin, without a trailing slash. The app validates this configuration before
   starting because Compose selects `IMAGE_STORAGE=r2`.
5. Point the site's DNS A/AAAA records to the server and allow ports 80 and 443 through
   the host/network firewall.

Do not put production credentials in `.env.production.example`, Docker images, or Git.

## Start and verify

```bash
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production ps
curl -fsS https://your-domain.example/api/health
```

The health endpoint should return `{"ok":true,"service":"rewildsrilanka-api","database":"sqlite"}`.
The browser and API share the same origin; the production image does not use a separate
Pages or Railway API URL.

## Persistent data and WhatsApp

Compose's `app_data` volume is mounted at `/data` and contains:

- `/data/rewild.db` — SQLite database
- `/data/whatsapp-session` — linked WhatsApp QR credentials
- `/data/uploads` — local fallback uploads

Do not remove the `app_data` volume when updating the container. Back it up regularly.
The Caddy data/config volumes preserve HTTPS certificates and proxy state.

After the first start, sign in to the admin dashboard and check the seeded content. Link
the WhatsApp sender from **Settings → WhatsApp QR Connection**. Set recipients separately
in **Settings → WhatsApp Alert Recipient Number(s)**.

## Existing data migration

This deployment starts with the Node API's SQLite schema and does not automatically copy
Cloudflare D1 or Railway SQLite records. Before switching a live domain, export and migrate
the required settings, applications, donations, and images, then verify them on this
server. Existing `/uploads/...` image references must either remain available in the
persistent local upload directory or be migrated to R2 and updated to their public URLs.
