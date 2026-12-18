# Rewild Sri Lanka — Mountain Reforestation & Volunteer Platform

A lightweight, responsive React + Node.js/Express + SQLite web platform for the **Rewild Sri Lanka** mountain reforestation camp.

## Running Locally

Requires **Node.js 22 LTS** (uses built-in `node:sqlite` — no separate database server needed).

1. **Start the backend API:**
   ```bash
   npm run server:dev
   ```
2. **Start the frontend:**
   ```bash
   npm run dev
   ```
   *(Loads `.env` `VITE_STAGE=5` by default; stage-specific scripts `dev:stage1`..`dev:stage5` and `build:stage1`..`build:stage5` are in [package.json](file:///Users/franivan/Documents/DeveOps/rewildsrilanka/package.json).)*
3. **Administration Dashboard (`#/admin`):**
   - URL: `http://localhost:5173/#/admin`
   - Admin login: `admin@rewildsrilanka.org`; set a unique `ADMIN_PASSWORD` in `server/.env`.

## Key Integrations
- **WhatsApp Camp Alerts:** The recipient is configured in Admin → Settings → WhatsApp Alert Recipient Number(s); automated delivery can use the linked QR account, CallMeBot, Meta WhatsApp Cloud API, or a webhook.
- **PayHere (Sri Lanka):** Checkout & MD5-verified `notify_url` webhook supporting `LKR` and `USD`.
- **Guided Camp Chatbot:** Built-in lightweight assistant (`CampChatbot`) helping visitors explore camp details, mountain sections, volunteer types, and donations.
- **Deployment & Maintenance:** See [DEPLOYMENT.md](file:///Users/franivan/Documents/DeveOps/rewildsrilanka/DEPLOYMENT.md).
- **Self-hosted production:** See [DEPLOYMENT_SELF_HOSTED.md](./DEPLOYMENT_SELF_HOSTED.md).
