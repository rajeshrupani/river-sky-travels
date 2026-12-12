# Deploy on Render (recommended for this app)

Netlify is for static sites. This app is a **long-running Node server with SQLite**, so Netlify cannot run it by uploading the ZIP. That is why URLs/assets show “missing” or “Page not found” — Netlify is serving the files statically and never runs `server.js`.

Use Render (or Railway/Fly/VPS) for the app.

## 1. Put the app in a Git repo

1. Extract `RiverSkyTravels-Website-Deploy.zip`.
2. Create a GitHub repository (private is fine).
3. Commit the **contents** (the folder with `package.json`, `server.js`, `render.yaml`).

Do not commit `.env` or `data/`.

## 2. Create the Render service

1. Sign in at <https://render.com>.
2. **New → Blueprint** → connect the repo.
3. Render reads `render.yaml` and asks for the secret env vars.
4. Choose the **Starter** plan (a persistent disk is required; free instances have ephemeral storage and sleep).
5. Apply/deploy.

If you prefer a manual Web Service:

- Runtime: Node
- Build command: `npm install --omit=dev`
- Start command: `node server.js`
- Health check path: `/healthz`
- Disk: 1 GB mounted at `/opt/render/project/src/data`

## 3. Environment variables

Set these in Render → Environment:

```env
NODE_ENV=production
SITE_URL=https://riverandskytravels.in
ADMIN_PASSWORD=strong-password
SESSION_SECRET=long-random-string
PAYMENT_PROVIDER=razorpay
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
UPI_ID=...
UPI_NAME=R & S Travels
BANK_NAME=...
BANK_ACCOUNT_NAME=R & S Travels
BANK_ACCOUNT_NUMBER=...
BANK_IFSC=...
BANK_BRANCH=...
INGEST_SECRET=long-random-string
GSTIN=...
SUPPORT_EMAIL=harsh9rupani@gmail.com
SUPPORT_PHONE=+91 99305 27837
```

`SITE_URL` must be the final HTTPS URL. `RAZORPAY_KEY_SECRET` and webhook secret are not public.

## 4. Domain

Render gives you `https://river-sky-travels.onrender.com`. Test there first.

Then add a custom domain:

- `riverandskytravels.in` (replace the old site), or
- `book.riverandskytravels.in` (keep the current brochure site and put booking on a subdomain).

Render shows the DNS record to add (usually an `A` record or `CNAME`). Keep the old site backed up until the new one is verified.

## 5. Razorpay webhook

```
https://riverandskytravels.in/api/webhooks/razorpay
```

Events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`.

## 6. Verify

- `https://your-domain/healthz` → `"ok":true`
- `/` loads
- `/admin/login` works with `ADMIN_PASSWORD`
- create a test booking and pay with Razorpay test keys
- webhook delivery returns `200`
- `data/river-sky.db` persists after a redeploy (disk mounted)

## Netlify alternative (static front door only)

If you want Netlify for the marketing site, keep it static and point “Book now” to the Render app on `book.riverandskytravels.in`. Do not upload this Node app to Netlify; it will not execute.

## Cost

Render’s Starter plan + 1 GB disk is a small monthly cost. Railway/Fly/VPS are alternatives; the key requirements are **Node 24** and a **persistent disk** for `data/`.
