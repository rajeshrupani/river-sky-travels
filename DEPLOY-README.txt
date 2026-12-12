River & Sky Travels — deployable website
========================================

WHAT THIS IS
  Node 24 web app for riverandskytravels.in: flights, hotels, holidays,
  checkout, payment gateway, ticket/invoice, admin desk and Gmail inbox.

REQUIREMENTS
  - Node.js 24 or newer (it uses Node's built-in SQLite).
  - A host that can run a persistent Node process (VPS, Render, Railway,
    Fly.io, Docker, or cPanel "Setup Node.js App").
  - HTTPS on the final domain.

UPLOAD
  1. Extract this ZIP.
  2. Upload the CONTENTS to your application root (the folder that will
     contain package.json and server.js). Do not upload the ZIP as a folder.
  3. Do not upload a local "data" folder; the app creates it on first run.

CONFIGURE
  Copy ".env.example" to ".env" and fill in:
    SITE_URL=https://riverandskytravels.in
    ADMIN_PASSWORD=<strong password>
    SESSION_SECRET=<long random string>
    NODE_ENV=production

    PAYMENT_PROVIDER=razorpay
    RAZORPAY_KEY_ID=...
    RAZORPAY_KEY_SECRET=...
    RAZORPAY_WEBHOOK_SECRET=...

    UPI_ID=...
    BANK_NAME=...
    BANK_ACCOUNT_NAME=R & S Travels
    BANK_ACCOUNT_NUMBER=...
    BANK_IFSC=...

    INGEST_SECRET=<long random string>
    GSTIN=<if registered>
    SUPPORT_EMAIL=...
    SUPPORT_PHONE=...
  Never commit or email the .env file.

START
  Command: node server.js
  Port:    PORT env var, or 8787 by default.
  Health:  GET /healthz  -> {"ok":true,"mode":"live"|"preview",...}
  Admin:   https://riverandskytravels.in/admin

  Host-specific:
  - cPanel: Setup Node.js App -> Application root = this folder,
    Application startup file = server.js, Node 24, add env vars,
    run "npm install" (no dependencies) then restart.
  - Render/Railway: Start command "node server.js"; add a persistent
    disk/volume mounted at /app/data so SQLite survives deploys.
  - VPS: run with systemd or pm2; put Nginx/Caddy in front for HTTPS.
  - Docker: docker build -t river-sky . ; docker run with -v data:/app/data.

PAYMENT WEBHOOKS
  Razorpay: https://riverandskytravels.in/api/webhooks/razorpay
    Events: payment.captured, payment.failed, order.paid, refund.processed
  Cashfree (optional): https://riverandskytravels.in/api/webhooks/cashfree
    Events: PAYMENT_SUCCESS_WEBHOOK, PAYMENT_FAILED_WEBHOOK,
            PAYMENT_USER_DROPPED_WEBHOOK, REFUND_STATUS_WEBHOOK

FIRST RUN
  1. Check /healthz.
  2. Log in at /admin with ADMIN_PASSWORD.
  3. Change ADMIN_PASSWORD and SESSION_SECRET before announcing the site.
  4. Run a small live/test payment and verify the booking in Admin.
  5. Confirm the gateway webhook returns 200.

PRODUCTION BEHAVIOUR (fixed build, 11 Dec 2026)
  With NODE_ENV=production:
  - Simulated payments are refused; without gateway keys, online payment is off.
  - Flight and hotel searches open an enquiry form. Holidays stay bookable.
  - No demo bookings are created. PNRs are never generated.
  Set CLIENT_IP_HEADER (see .env.example) so one visitor cannot lock admin for all.

IMPORTANT
  - The app uses SQLite at ./data/river-sky.db. Back it up; do not run it on
    an ephemeral filesystem without a persistent volume.
  - Keep .env and data/ private.
  - The demo shows sample fares until you connect a flight/hotel supplier.
  - Do not claim a MakeMyTrip partnership until it is signed.
  - Full deployment and go-live checklists are in the handover package (docs/DEPLOYMENT.md, docs/GO-LIVE.md).

SUPPORT
  Admin: /admin
  Health: /healthz
