# Free-Tier Cloud Deployment Guide ($0/month)

Host **ParkWise (BCP)** live on the internet with **$0/month** recurring fees using **TiDB Cloud Serverless** (MySQL 8.0), **Render Free Docker Web Service** (PHP 8.3 Apache), and **Vercel Hobby** or **Netlify Free** (React SPA + same-origin `/api/*` proxy).

---

## Architecture Overview

1. **Database — TiDB Cloud Serverless (Singapore, `$0` spending cap):**
   - Free tier includes `5 GiB` storage and `50M RU/month` with hard `--spending-limit-monthly 0`.
   - Enforces TLS (`DB_SSL=true`, `DB_PORT=4000`, `DB_SSL_CA=/etc/ssl/certs/ca-certificates.crt`).
2. **Backend API — Render Free Web Service (Singapore, Docker):**
   - Built directly from [`docker/backend.Dockerfile`](../../docker/backend.Dockerfile) + [`render.yaml`](../../render.yaml).
   - [`docker/entrypoint.sh`](../../docker/entrypoint.sh) binds Apache to Render's dynamic `$PORT` automatically while preserving port `80` for local Docker Compose.
3. **Frontend — Vercel (`vercel.json`) or Netlify (`netlify.toml`):**
   - Reverse-proxies `/api/*` same-origin to the Render backend URL so PHP `PARKWISE_SESSID` session cookies stay **first-party** across iPad Safari, iOS, Chrome, Firefox, and Edge (zero third-party cookie blocking).
4. **Optional Keepalive (Disabled by Default):**
   - [`scripts/render-keepalive.sh`](../../scripts/render-keepalive.sh) and [`.github/workflows/render-keepalive.yml`](../../.github/workflows/render-keepalive.yml) stay manual-only (`workflow_dispatch`) by default so Render's 750 free instance-hours/month workspace pool is preserved.
   - To enable automated pings later, uncomment either the **Campus Hours (~400h/mo)** or **24/7 (~720h/mo)** cron schedule in `.github/workflows/render-keepalive.yml` and set GitHub repository variable `RENDER_HEALTH_URL`.

---

## Step-by-Step Deployment

### 1. Provision & Seed TiDB Cloud Serverless ($0 Cap)

```bash
ticloud serverless create \
  --display-name parkwise-bcp \
  --region regions/aws-ap-southeast-1 \
  --spending-limit-monthly 0

# Import database/schema.sql idempotently via pure PHP PDO over TLS:
DB_HOST="<gateway>.ap-southeast-1.prod.aws.tidbcloud.com" \
DB_PORT="4000" \
DB_NAME="parkwise_bcp" \
DB_USER="<prefix>.root" \
DB_PASS="<generated-password>" \
DB_SSL="true" \
php scripts/seed-remote-db.php
```

### 2. Deploy PHP API on Render Free Tier (`render.yaml`)

1. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint** → select `CodeExplorer430/parkwise`.
2. Render reads [`render.yaml`](../../render.yaml) and prompts for the 3 secret variables:
   - `DB_HOST` (TiDB Cloud host)
   - `DB_USER` (TiDB Cloud username)
   - `DB_PASS` (TiDB Cloud root password)
3. Deploy and verify `https://<your-service>.onrender.com/api/health.php` returns `{"status":"ok",...,"driver":"mysql"}`.

### 3. Deploy Frontend on Vercel (or Netlify)

If your Render URL differs from `https://parkwise-api.onrender.com`, update the destination URL in [`vercel.json`](../../vercel.json) (and [`netlify.toml`](../../netlify.toml)), then deploy:

```bash
# Vercel Hobby
vercel --prod

# Or Netlify Free
netlify deploy --prod
```

---

## Alternative: Oracle Cloud Infrastructure (OCI) Always Free

If you later acquire an OCI Always Free ARM VM (`VM.Standard.A1.Flex`, up to 4 OCPUs / 24 GB RAM), run the entire self-contained 3-container stack directly with zero sleep:

```bash
git clone https://github.com/CodeExplorer430/parkwise.git
cd parkwise
docker compose up -d --build
```
