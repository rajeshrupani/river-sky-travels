'use strict';

/**
 * Configuration for River & Sky Travels.
 * Values come from environment variables (optionally loaded from .env).
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const ENV_FILE = path.join(ROOT, '.env');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}
loadEnvFile(ENV_FILE);

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const port = num(process.env.PORT, 8787);
const siteUrl = (process.env.SITE_URL || `http://localhost:${port}`).replace(/\/$/, '');
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
const cashfreeAppId = process.env.CASHFREE_APP_ID || '';
const cashfreeSecretKey = process.env.CASHFREE_SECRET_KEY || '';
const cashfreeEnv = (process.env.CASHFREE_ENV || 'sandbox').toLowerCase() === 'production' ? 'production' : 'sandbox';
const razorpayConfigured = Boolean(razorpayKeyId && razorpayKeySecret);
const cashfreeConfigured = Boolean(cashfreeAppId && cashfreeSecretKey);
const requestedProvider = String(process.env.PAYMENT_PROVIDER || '').toLowerCase();
const paymentProvider = ['razorpay', 'cashfree'].includes(requestedProvider)
  ? requestedProvider
  : cashfreeConfigured
    ? 'cashfree'
    : razorpayConfigured
      ? 'razorpay'
      : 'demo';
const paymentEnabled = paymentProvider === 'cashfree'
  ? cashfreeConfigured
  : paymentProvider === 'razorpay'
    ? razorpayConfigured
    : false;

const config = {
  root: ROOT,
  publicDir: path.join(ROOT, 'public'),
  dataDir: path.join(ROOT, 'data'),
  port,
  siteUrl,
  production: process.env.NODE_ENV === 'production',
  brand: {
    name: process.env.BRAND_NAME || 'River & Sky Travels',
    legalName: process.env.LEGAL_NAME || 'R & S Travels',
    tagline: 'Explore more, worry less.',
    phone: process.env.SUPPORT_PHONE || '+91 99305 27837',
    whatsapp: process.env.SUPPORT_WHATSAPP || '919930527837',
    email: process.env.SUPPORT_EMAIL || 'harsh9rupani@gmail.com',
    city: process.env.CITY || 'Mumbai',
    website: 'riverandskytravels.in',
    founded: '2026',
  },
  partners: [
    {
      name: 'Harsh Rupani',
      role: 'Founder & Travel Consultant',
      phone: '+91 99305 27837',
      whatsapp: '919930527837',
      email: 'harsh9rupani@gmail.com',
      initials: 'HR',
    },
    {
      name: 'Sahil Ahuja',
      role: 'Founder & Holidays',
      phone: '+91 70217 43042',
      whatsapp: '917021743042',
      email: 'sahil@riverandskytravels.in',
      initials: 'SA',
    },
  ],
  admin: {
    password: process.env.ADMIN_PASSWORD || 'change-me-now',
    sessionSecret:
      process.env.SESSION_SECRET ||
      crypto.createHash('sha256').update(`${ROOT}:river-sky-default`).digest('hex'),
    cookieName: 'rs_admin',
    sessionHours: 12,
  },
  razorpay: {
    keyId: razorpayKeyId,
    keySecret: razorpayKeySecret,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    enabled: razorpayConfigured,
  },
  cashfree: {
    appId: cashfreeAppId,
    secretKey: cashfreeSecretKey,
    env: cashfreeEnv,
    apiVersion: process.env.CASHFREE_API_VERSION || '2023-08-01',
    enabled: cashfreeConfigured,
  },
  payments: {
    provider: paymentProvider,
    enabled: paymentEnabled,
    label: paymentEnabled
      ? paymentProvider === 'cashfree' ? 'Cashfree' : 'Razorpay'
      : 'Preview mode',
    mode: paymentProvider === 'cashfree' ? cashfreeEnv : 'test',
  },
  bank: {
    upiId: process.env.UPI_ID || '',
    upiName: process.env.UPI_NAME || 'R & S Travels',
    bankName: process.env.BANK_NAME || '',
    accountName: process.env.BANK_ACCOUNT_NAME || 'R & S Travels',
    accountNumber: process.env.BANK_ACCOUNT_NUMBER || '',
    ifsc: process.env.BANK_IFSC || '',
    branch: process.env.BANK_BRANCH || '',
  },
  tax: {
    gstin: process.env.GSTIN || '',
    rate: num(process.env.GST_RATE, 0),
  },
  duffel: {
    apiKey: process.env.DUFFEL_API_KEY || '',
    apiVersion: process.env.DUFFEL_API_VERSION || 'v2',
    enabled: Boolean(process.env.DUFFEL_API_KEY),
  },
  mmt: {
    affiliateId: process.env.MMT_AFFILIATE_ID || '',
  },
  ingest: {
    secret: process.env.INGEST_SECRET || 'change-this-ingest-secret',
  },
  commission: {
    supplierRate: num(process.env.SUPPLIER_COMMISSION_RATE, 20),
    subBrokerRate: num(process.env.SUBBROKER_COMMISSION_RATE, 3),
  },
  demo: !paymentEnabled,
  // Sample fares, simulated payments and seeded demo bookings exist only
  // outside production. There is deliberately no setting to turn them on there.
  sampleMode: process.env.NODE_ENV !== 'production' || process.env.ENABLE_SAMPLE_SEARCH === 'true',
  // Header the host's proxy sets with the visitor's IP (see .env.example).
  clientIpHeader: String(process.env.CLIENT_IP_HEADER || '').trim().toLowerCase(),
};

config.bank.configured = Boolean(
  config.bank.upiId || (config.bank.accountNumber && config.bank.ifsc)
);

module.exports = config;
