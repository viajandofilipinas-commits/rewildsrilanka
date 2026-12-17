# Rewild Sri Lanka — Cloudflare Pages + D1 (UAT & Production Guide)

No Git repository or custom domain is required to launch a UAT environment on Cloudflare: Cloudflare Pages automatically assigns an HTTPS URL such as `https://rewildsrilanka-uat.pages.dev`.

## 1. Free-Tier Architecture (Option 2 — 100% Cloudflare)
- **Frontend & Static Assets:** Cloudflare Pages (`dist/`, including `/uploads/*.jpg` seed images) — `$0/month`, unlimited static bandwidth, automatic HTTPS.
- **API Backend:** Cloudflare Pages Functions ([functions/api/[[route]].js](file:///Users/franivan/Documents/DeveOps/rewildsrilanka/functions/api/[[route]].js)) powered by **Hono**.
- **Database:** Cloudflare D1 (`rewild-db-uat`) — `$0/month` (5 GB storage, 5M row reads/day, 100k row writes/day, **no credit card required**).
- **Optional R2 Media Uploads:** Cloudflare R2 offers 10 GB/month free (`$0` egress), but requires a payment method on file in Cloudflare Billing. Without R2, paste external image URLs (e.g. Cloudinary) in `#/admin`.

---

## 2. Step-by-Step UAT Deployment from Your Mac (No Git Required)

1. **Authenticate Wrangler with your Cloudflare account:**
   ```bash
   npx wrangler login
   ```

2. **Create the D1 database in Cloudflare (free, no card needed):**
   ```bash
   npx wrangler d1 create rewild-db-uat
   ```
   Copy the `database_id` printed in the terminal and replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` inside [wrangler.toml](file:///Users/franivan/Documents/DeveOps/rewildsrilanka/wrangler.toml).

3. **Run the schema + sample data migrations on the remote D1 database:**
   ```bash
   npm run uat:db-remote
   ```

4. **Deploy the app (`dist/` + `/api/*` Pages Functions) to Cloudflare Pages:**
   ```bash
   npm run uat:deploy
   ```
   When prompted to create a new Pages project, confirm `rewildsrilanka-uat` (production branch `main`). Cloudflare will output your live HTTPS UAT URL: `https://rewildsrilanka-uat.pages.dev`.

5. **Set your environment secrets in Cloudflare Dashboard:**
   Go to **Workers & Pages → rewildsrilanka-uat → Settings → Variables and Secrets** and add:
   - `AUTH_SECRET`: a long random secret string
   - `ADMIN_PASSWORD`: strong password for `admin@rewildsrilanka.org`
   - *(Optional)* `CALLMEBOT_APIKEY`, `RESEND_API_KEY`, `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_SANDBOX=true`

   Configure WhatsApp recipients in **Admin → Settings → WhatsApp Alert Recipient Number(s)**.
   WhatsApp notifications are skipped when this setting is empty; they never fall back to a
   public contact number or an environment default.

   Also link the D1 binding under **Settings → Bindings → Add → D1 database** (`Variable name: DB` → `rewild-db-uat`), then run `npm run uat:deploy` once more if needed.

---

## 3. Going Live With Your Domain Later
Once the client approves the UAT environment:
1. Add your domain to Cloudflare DNS.
2. In **Workers & Pages → rewildsrilanka-uat → Custom domains**, click **Set up a custom domain** and enter your domain.
3. Switch `PAYHERE_SANDBOX` to `false` (with live PayHere credentials) when ready for real donations.

---

## Alternative: Self-Hosted Node.js + SQLite (`server/`)
The standalone Node.js 22 + Express + `node:sqlite` backend remains available in `server/` if you ever choose to host on a Linux VM (`npm run server` + `npm run build:stage5`).

### Optional WhatsApp QR API alongside Pages + D1
The Pages Functions continue serving the website and its D1 data. To use QR pairing, deploy `server/` separately as a persistent Node.js 22 service with persistent storage for `server/data/` (SQLite database and WhatsApp session files).

Configure the Node service with:
- `CLIENT_URL=https://rewildsrilanka.pages.dev` (add other allowed origins separated by commas if needed)
- `AUTH_SECRET` set to the exact same secret configured for the Cloudflare Pages Functions
- `ADMIN_EMAIL` set to the administrator email used in Pages
- `ADMIN_PASSWORD` set to a strong password; Node creates its own local admin record if needed
- `SQLITE_PATH=./data/rewild.db` or another path on the persistent volume

After the Node service is live, build and deploy Pages with its public HTTPS origin:
```bash
VITE_WHATSAPP_API_URL=https://YOUR-NODE-API-HOST npm run uat:deploy
```
Do not set `VITE_API_URL` for this arrangement: only WhatsApp QR calls should use Node, while all other app APIs continue using Pages Functions and D1. The Node service's SQLite database is separate from D1.
