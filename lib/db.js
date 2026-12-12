'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { randomId, bookingRef, pnr, addDaysISO, isoDate } = require('./util');
const { PACKAGES, AIRPORT_BY_CODE } = require('./catalog');
const config = require('../config');

const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'river-sky.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  service_type TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'website',
  collection_route TEXT NOT NULL DEFAULT 'agency',
  partner TEXT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT,
  travel_date TEXT,
  return_date TEXT,
  pax INTEGER NOT NULL DEFAULT 1,
  destination TEXT,
  supplier TEXT,
  supplier_ref TEXT,
  pnr TEXT,
  base_amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  fee_amount REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  cost_amount REAL NOT NULL DEFAULT 0,
  commission_rate REAL NOT NULL DEFAULT 0,
  commission_amount REAL NOT NULL DEFAULT 0,
  amount_paid REAL NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  due_date TEXT,
  notes TEXT,
  meta TEXT NOT NULL DEFAULT '{}',
  quote_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(phone);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_ref TEXT,
  amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'created',
  method TEXT,
  note TEXT,
  raw TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id TEXT,
  type TEXT NOT NULL,
  message TEXT,
  data TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS emails (
  id TEXT PRIMARY KEY,
  account TEXT,
  message_id TEXT UNIQUE,
  subject TEXT,
  from_addr TEXT,
  received_at TEXT,
  snippet TEXT,
  parsed TEXT,
  booking_id TEXT,
  status TEXT NOT NULL DEFAULT 'needs_review',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  destination TEXT,
  travel_dates TEXT,
  service TEXT,
  budget TEXT,
  message TEXT,
  source TEXT DEFAULT 'website',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

const now = () => new Date().toISOString();

function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

function get(sql, ...params) {
  return db.prepare(sql).get(...params);
}

function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

function setting(key, fallback = null) {
  const row = get('SELECT value FROM settings WHERE key = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value);
  } catch {
    return row.value;
  }
}

function setSetting(key, value) {
  run(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value)
  );
}

function logEvent(bookingId, type, message, data = null) {
  run(
    'INSERT INTO events (booking_id, type, message, data, created_at) VALUES (?, ?, ?, ?, ?)',
    bookingId,
    type,
    message,
    data ? JSON.stringify(data) : null,
    now()
  );
}

function createBooking(input) {
  const ref = input.id || bookingRef();
  const timestamp = now();
  const pax = Number(input.pax) || 1;
  const total = Number(input.total_amount) || 0;
  const cost = Number(input.cost_amount) || 0;
  const commission = input.commission_amount !== undefined
    ? Number(input.commission_amount)
    : Math.max(0, total - cost);
  run(
    `INSERT INTO bookings
      (id, status, service_type, source, collection_route, partner, customer_name, phone, email, city,
       travel_date, return_date, pax, destination, supplier, supplier_ref, pnr,
       base_amount, tax_amount, fee_amount, discount, total_amount, cost_amount,
       commission_rate, commission_amount, amount_paid, payment_status, due_date, notes, meta, quote_id,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ref,
    input.status || 'pending_payment',
    input.service_type || 'flight',
    input.source || 'website',
    input.collection_route || 'agency',
    input.partner || 'Harsh Rupani',
    input.customer_name || '',
    input.phone || '',
    input.email || '',
    input.city || '',
    input.travel_date || null,
    input.return_date || null,
    pax,
    input.destination || '',
    input.supplier || 'River & Sky desk',
    input.supplier_ref || null,
    input.pnr || null,
    Number(input.base_amount) || 0,
    Number(input.tax_amount) || 0,
    Number(input.fee_amount) || 0,
    Number(input.discount) || 0,
    total,
    cost,
    Number(input.commission_rate) || 0,
    commission,
    Number(input.amount_paid) || 0,
    input.payment_status || 'unpaid',
    input.due_date || addDaysISO(new Date(), 1),
    input.notes || '',
    JSON.stringify(input.meta || {}),
    input.quote_id || null,
    timestamp,
    timestamp
  );
  logEvent(ref, 'created', `${input.service_type || 'flight'} booking created`);
  return getBooking(ref);
}

const FIELD_MAP = {
  status: 'status',
  partner: 'partner',
  supplier: 'supplier',
  supplierRef: 'supplier_ref',
  pnr: 'pnr',
  travelDate: 'travel_date',
  returnDate: 'return_date',
  amountPaid: 'amount_paid',
  paymentStatus: 'payment_status',
  dueDate: 'due_date',
  notes: 'notes',
  costAmount: 'cost_amount',
  totalAmount: 'total_amount',
  commissionAmount: 'commission_amount',
  customerName: 'customer_name',
  phone: 'phone',
  email: 'email',
};

function updateBooking(ref, patch = {}) {
  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(FIELD_MAP)) {
    if (patch[key] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(patch[key]);
    }
  }
  if (patch.meta !== undefined) {
    sets.push('meta = ?');
    values.push(JSON.stringify(patch.meta));
  }
  if (!sets.length) return getBooking(ref);
  sets.push('updated_at = ?');
  values.push(now());
  values.push(ref);
  run(`UPDATE bookings SET ${sets.join(', ')} WHERE id = ?`, ...values);
  return getBooking(ref);
}

function getBooking(ref) {
  const row = get('SELECT * FROM bookings WHERE id = ?', String(ref || '').toUpperCase());
  if (!row) return null;
  return hydrate(row);
}

function hydrate(row) {
  let meta = {};
  try {
    meta = JSON.parse(row.meta || '{}');
  } catch {
    meta = {};
  }
  return {
    ...row,
    meta,
    balance: Math.max(0, Number(row.total_amount) - Number(row.amount_paid)),
    isPaid: row.payment_status === 'paid' || Number(row.amount_paid) + 0.5 >= Number(row.total_amount),
  };
}

function listBookings({ status, q, limit = 100 } = {}) {
  const where = [];
  const params = [];
  if (status && status !== 'all') {
    where.push('status = ?');
    params.push(status);
  }
  if (q) {
    where.push('(id LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR email LIKE ? OR pnr LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  const sql = `SELECT * FROM bookings ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ?`;
  return all(sql, ...params, Number(limit)).map(hydrate);
}

function recordPayment(input) {
  const id = input.id || `pay_${randomId(10, 'abcdefghijklmnopqrstuvwxyz0123456789')}`;
  const timestamp = now();
  run(
    `INSERT INTO payments (id, booking_id, provider, provider_ref, amount, status, method, note, raw, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.bookingId,
    input.provider || 'manual',
    input.providerRef || null,
    Number(input.amount) || 0,
    input.status || 'created',
    input.method || null,
    input.note || '',
    input.raw ? JSON.stringify(input.raw) : null,
    timestamp,
    timestamp
  );
  return id;
}

function updatePayment(id, patch = {}) {
  const sets = [];
  const values = [];
  for (const key of ['status', 'provider_ref', 'method', 'note', 'amount', 'raw']) {
    if (patch[key] !== undefined) {
      sets.push(`${key} = ?`);
      values.push(key === 'raw' ? JSON.stringify(patch[key]) : patch[key]);
    }
  }
  if (!sets.length) return;
  sets.push('updated_at = ?');
  values.push(now(), id);
  run(`UPDATE payments SET ${sets.join(', ')} WHERE id = ?`, ...values);
}

function recalcBooking(ref) {
  const booking = getBooking(ref);
  if (!booking) return null;
  const captured = get(
    "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE booking_id = ? AND status = 'captured'",
    ref
  );
  const pending = get(
    "SELECT COALESCE(SUM(amount), 0) AS pending FROM payments WHERE booking_id = ? AND status IN ('created', 'pending', 'verification_pending')",
    ref
  );
  const paid = Math.round(Number(captured.paid) * 100) / 100;
  const total = Number(booking.total_amount);
  let paymentStatus = 'unpaid';
  if (paid > 0 && paid + 0.5 < total) paymentStatus = 'partial';
  if (paid + 0.5 >= total) paymentStatus = 'paid';
  if (Number(pending.pending) > 0 && paid + 0.5 < total) paymentStatus = paymentStatus === 'unpaid' ? 'verification_pending' : paymentStatus;

  let status = booking.status;
  if (booking.status === 'pending_payment' && paid + 0.5 >= total) status = 'confirmed';
  if (booking.status === 'pending_payment' && paid > 0 && paid + 0.5 < total) status = 'part_paid';

  updateBooking(ref, { amountPaid: paid, paymentStatus, status });

  // A flight PNR or hotel voucher must come from the supplier, so outside
  // sample mode only our own holiday reference is generated here.
  if (status === 'confirmed' && !booking.supplier_ref && (config.sampleMode || booking.service_type === 'holiday')) {
    const prefix = booking.service_type === 'flight' ? '' : booking.service_type === 'hotel' ? 'VCH-' : 'HOL-';
    const value = booking.service_type === 'flight' ? pnr() : `${prefix}${randomId(6)}`;
    updateBooking(ref, { supplierRef: value, pnr: booking.service_type === 'flight' ? value : booking.pnr });
    logEvent(ref, 'fulfilled', `Supplier reference issued: ${value}`);
  }

  if (status === 'confirmed' && booking.status === 'pending_payment') {
    logEvent(ref, 'confirmed', 'Payment captured — booking confirmed');
  }
  return getBooking(ref);
}

function listPayments({ status, limit = 100 } = {}) {
  if (status && status !== 'all') {
    return all('SELECT * FROM payments WHERE status = ? ORDER BY created_at DESC LIMIT ?', status, limit);
  }
  return all('SELECT * FROM payments ORDER BY created_at DESC LIMIT ?', limit);
}

function paymentsFor(ref) {
  return all('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC', ref);
}

function eventsFor(ref) {
  return all('SELECT * FROM events WHERE booking_id = ? ORDER BY id DESC', ref);
}

function saveEmail(input) {
  const id = input.id || `em_${randomId(12, 'abcdefghijklmnopqrstuvwxyz0123456789')}`;
  const existing = input.message_id
    ? get('SELECT id FROM emails WHERE message_id = ?', input.message_id)
    : null;
  if (existing) return existing.id;
  run(
    `INSERT INTO emails (id, account, message_id, subject, from_addr, received_at, snippet, parsed, booking_id, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.account || '',
    input.message_id || null,
    input.subject || '',
    input.from_addr || '',
    input.received_at || now(),
    input.snippet || '',
    JSON.stringify(input.parsed || {}),
    input.booking_id || null,
    input.status || 'needs_review',
    now()
  );
  return id;
}

function listEmails({ status, limit = 50 } = {}) {
  const rows = status && status !== 'all'
    ? all('SELECT * FROM emails WHERE status = ? ORDER BY received_at DESC LIMIT ?', status, limit)
    : all('SELECT * FROM emails ORDER BY received_at DESC LIMIT ?', limit);
  return rows.map((row) => {
    let parsed = {};
    try {
      parsed = JSON.parse(row.parsed || '{}');
    } catch {
      parsed = {};
    }
    return { ...row, parsed };
  });
}

function createInquiry(input) {
  const result = run(
    `INSERT INTO inquiries (name, phone, email, destination, travel_dates, service, budget, message, source, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    input.name || '',
    input.phone || '',
    input.email || '',
    input.destination || '',
    input.travel_dates || '',
    input.service || 'General',
    input.budget || '',
    input.message || '',
    input.source || 'website',
    now()
  );
  return Number(result.lastInsertRowid);
}

function listInquiries(limit = 100) {
  return all('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ?', limit);
}

function stats() {
  const today = isoDate(new Date());
  const monthStart = `${today.slice(0, 7)}-01`;
  const totals = get(
    `SELECT COUNT(*) AS bookings,
            COALESCE(SUM(total_amount), 0) AS billed,
            COALESCE(SUM(amount_paid), 0) AS collected,
            COALESCE(SUM(CASE WHEN date(created_at) >= date(?) THEN total_amount ELSE 0 END), 0) AS month_billed,
            COALESCE(SUM(CASE WHEN date(created_at) >= date(?) THEN amount_paid ELSE 0 END), 0) AS month_collected,
            COALESCE(SUM(commission_amount), 0) AS commission
     FROM bookings WHERE status != 'cancelled'`,
    monthStart,
    monthStart
  );
  const pending = get(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount - amount_paid), 0) AS amount
     FROM bookings WHERE status IN ('pending_payment','part_paid')`
  );
  const confirmed = get("SELECT COUNT(*) AS count FROM bookings WHERE status = 'confirmed'");
  const unverified = get(
    "SELECT COUNT(*) AS count FROM payments WHERE status = 'verification_pending'"
  );
  const emails = get("SELECT COUNT(*) AS count FROM emails WHERE status = 'needs_review'");
  const inquiries = get("SELECT COUNT(*) AS count FROM inquiries WHERE status = 'new'");
  return { ...totals, pending, confirmed, unverified, emails, inquiries };
}

function seedIfEmpty() {
  if (!config.sampleMode) return false;
  if (setting('seeded')) return false;
  if (get('SELECT COUNT(*) AS count FROM bookings').count > 0) {
    setSetting('seeded', true);
    return false;
  }

  const base = new Date();
  const flights = [
    {
      ref: 'RS7K2M9Q', name: 'Aarav Mehta', phone: '9820011223', email: 'aarav.mehta@example.com',
      route: 'BOM → DXB', travel: addDaysISO(base, 24), pax: 2, total: 46800, status: 'confirmed', paid: true,
      airline: 'Emirates', code: 'EK', flightNo: 'EK 507', depart: '03:10', arrive: '05:05', fare: 'Flex',
      partner: 'Harsh Rupani',
    },
    {
      ref: 'RS4T8N2X', name: 'Priya Nair', phone: '9930022114', email: 'priya.nair@example.com',
      route: 'BOM → DPS', travel: addDaysISO(base, 41), pax: 2, total: 58900, status: 'pending_payment', paid: false,
      airline: 'Singapore Airlines', code: 'SQ', flightNo: 'SQ 423', depart: '23:45', arrive: '13:10', fare: 'Saver',
      partner: 'Sahil Ahuja',
    },
    {
      ref: 'RS9W3J5L', name: 'Rohit & Sneha Kulkarni', phone: '9867033445', email: 'rohit.k@example.com',
      route: 'BOM → MLE', travel: addDaysISO(base, 18), pax: 2, total: 96400, status: 'confirmed', paid: true,
      airline: 'IndiGo', code: '6E', flightNo: '6E 1131', depart: '09:20', arrive: '11:55', fare: 'Flex',
      partner: 'Sahil Ahuja',
    },
    {
      ref: 'RS2H6C8V', name: 'Devansh Shah', phone: '9004055667', email: 'devansh.shah@example.com',
      route: 'BOM → COK', travel: addDaysISO(base, 12), pax: 3, total: 85600, status: 'part_paid', paid: 30000,
      airline: 'Air India', code: 'AI', flightNo: 'AI 947', depart: '07:05', arrive: '09:10', fare: 'Saver',
      partner: 'Harsh Rupani',
    },
    {
      ref: 'RS5P1D7M', name: 'Meera Iyer', phone: '9769044778', email: 'meera.iyer@example.com',
      route: 'GOI → BOM', travel: addDaysISO(base, 6), pax: 1, total: 7420, status: 'confirmed', paid: true,
      airline: 'Akasa Air', code: 'QP', flightNo: 'QP 1382', depart: '18:40', arrive: '20:00', fare: 'Saver',
      partner: 'Harsh Rupani',
    },
    {
      ref: 'RS8B4R6T', name: 'Kunal Verma', phone: '9811066990', email: 'kunal.verma@example.com',
      route: 'DEL → SIN', travel: addDaysISO(base, 33), pax: 2, total: 51200, status: 'pending_payment', paid: false,
      airline: 'Air India', code: 'AI', flightNo: 'AI 380', depart: '13:30', arrive: '21:40', fare: 'Saver',
      partner: 'Sahil Ahuja',
    },
    {
      ref: 'RS3F9A1K', name: 'Tanvi Desai', phone: '9920044332', email: 'tanvi.desai@example.com',
      route: 'BOM → BKK', travel: addDaysISO(base, 9), pax: 2, total: 39600, status: 'cancelled', paid: 0,
      airline: 'Thai Airways', code: 'TG', flightNo: 'TG 318', depart: '23:55', arrive: '05:55', fare: 'Saver',
      partner: 'Harsh Rupani',
    },
    {
      ref: 'RS6L2Q4R', name: 'Siddharth Rao', phone: '9845099887', email: 'sid.rao@example.com',
      route: 'BLR → GOI', travel: addDaysISO(base, 15), pax: 4, total: 28600, status: 'confirmed', paid: true,
      airline: 'IndiGo', code: '6E', flightNo: '6E 6167', depart: '06:35', arrive: '08:00', fare: 'Flex',
      partner: 'Sahil Ahuja',
    },
    {
      ref: 'RS1M7E3W', name: 'Farah Khan', phone: '9892012345', email: 'farah.khan@example.com',
      route: 'BOM → SXR', travel: addDaysISO(base, 28), pax: 2, total: 32400, status: 'confirmed', paid: true,
      airline: 'Air India Express', code: 'IX', flightNo: 'IX 1451', depart: '08:15', arrive: '10:50', fare: 'Saver',
      partner: 'Harsh Rupani',
    },
    {
      ref: 'RS0C5V8N', name: 'Aditya Joshi', phone: '9702033441', email: 'aditya.joshi@example.com',
      route: 'BOM → JAI', travel: addDaysISO(base, 4), pax: 2, total: 15800, status: 'confirmed', paid: true,
      airline: 'IndiGo', code: '6E', flightNo: '6E 2043', depart: '05:50', arrive: '07:35', fare: 'Saver',
      partner: 'Sahil Ahuja',
    },
  ];

  const hotels = [
    {
      ref: 'RS3J8N6Y', name: 'Nikhil & Ria Bhatt', phone: '9820033445', email: 'nikhil.bhatt@example.com',
      hotel: 'Ubud Terrace Villas', area: 'Ubud, Bali', travel: addDaysISO(base, 26), nights: 4, total: 62400,
      status: 'confirmed', paid: true, partner: 'Sahil Ahuja',
    },
    {
      ref: 'RS7S2K9D', name: 'Ananya Rao', phone: '9945066778', email: 'ananya.rao@example.com',
      hotel: 'Marina Crest Hotel', area: 'Dubai Marina', travel: addDaysISO(base, 19), nights: 3, total: 34800,
      status: 'pending_payment', paid: false, partner: 'Harsh Rupani',
    },
    {
      ref: 'RS5G1T4H', name: 'Vikram Sethi', phone: '9810077889', email: 'vikram.sethi@example.com',
      hotel: 'Fort Kochi Heritage Inn', area: 'Fort Kochi', travel: addDaysISO(base, 8), nights: 2, total: 10400,
      status: 'confirmed', paid: true, partner: 'Sahil Ahuja',
    },
  ];

  const holidays = [
    {
      ref: 'RS4D7P2C', name: 'Kavita & Family', phone: '9867055661', email: 'kavita.family@example.com',
      pkg: 'Kerala, Slowly', travel: addDaysISO(base, 35), pax: 4, total: 171200,
      status: 'confirmed', paid: true, partner: 'Harsh Rupani',
    },
    {
      ref: 'RS9V6X3Q', name: 'Arjun Malhotra', phone: '9971044556', email: 'arjun.malhotra@example.com',
      pkg: 'Bali for Two', travel: addDaysISO(base, 48), pax: 2, total: 193000,
      status: 'pending_payment', paid: false, partner: 'Sahil Ahuja',
    },
  ];

  for (const item of flights) {
    const cost = Math.round(item.total * 0.91);
    const [fromCode, toCode] = item.route.split(' → ');
    const departISO = `${item.travel}T${item.depart}:00+05:30`;
    const arriveISO = new Date(new Date(departISO).getTime() + 195 * 60000).toISOString();
    const fareObj = {
      code: item.fare.toUpperCase(),
      name: item.fare,
      price: Math.round(item.total / item.pax),
      baggage: item.fare === 'Flex' ? '25 kg' : '15 kg',
      refundable: item.fare === 'Flex',
      changeFee: item.fare === 'Flex' ? 0 : 3500,
    };
    const booking = createBooking({
      id: item.ref,
      status: item.status,
      service_type: 'flight',
      partner: item.partner,
      customer_name: item.name,
      phone: item.phone,
      email: item.email,
      city: 'Mumbai',
      travel_date: item.travel,
      pax: item.pax,
      destination: item.route,
      supplier: item.airline,
      total_amount: item.total,
      base_amount: Math.round(item.total - 2400),
      tax_amount: 2400,
      fee_amount: 199,
      cost_amount: cost,
      commission_amount: item.total - cost,
      amount_paid: item.paid ? item.total : 0,
      payment_status: item.paid ? 'paid' : 'unpaid',
      due_date: addDaysISO(base, 2),
      meta: {
        offer: {
          airline: item.airline,
          code: item.code,
          flightNo: item.flightNo,
          from: fromCode,
          to: toCode,
          fromCity: AIRPORT_BY_CODE[fromCode]?.city || fromCode,
          toCity: AIRPORT_BY_CODE[toCode]?.city || toCode,
          depart: departISO,
          arrive: arriveISO,
          departTime: item.depart,
          arriveTime: item.arrive,
          durationMin: 195,
          duration: '3h 15m',
          stops: 0,
          cabin: 'economy',
          cabinLabel: 'Economy',
          fareName: item.fare,
          baggage: item.fare === 'Flex' ? '25 kg' : '15 kg',
          refundable: item.fare === 'Flex',
          price: Math.round(item.total / item.pax),
          fares: [fareObj],
          segments: [{
            from: fromCode,
            to: toCode,
            depart: departISO,
            arrive: arriveISO,
            durationMin: 195,
            stops: 0,
            flightNo: item.flightNo,
            airline: item.airline,
            code: item.code,
          }],
        },
        fare: fareObj,
        search: { date: item.travel, adults: item.pax, children: 0, infants: 0, pax: item.pax, cabin: 'economy' },
        passengers: Array.from({ length: item.pax }, (_, index) => ({
          name: index === 0 ? item.name : `Guest ${index + 1}`,
          type: 'adult',
        })),
        contact: { email: item.email, phone: item.phone },
      },
    });
    if (item.paid) {
      recordPayment({
        bookingId: booking.id, provider: 'razorpay', providerRef: `pay_DEMO${booking.id}`,
        amount: item.total, status: 'captured', method: 'card', note: 'Demo seed payment',
      });
    } else if (item.status === 'part_paid') {
      recordPayment({
        bookingId: booking.id, provider: 'razorpay', providerRef: `pay_DEMO${booking.id}`,
        amount: item.paid, status: 'captured', method: 'upi', note: 'Demo seed part payment',
      });
    }
  }

  for (const item of hotels) {
    const cost = Math.round(item.total * 0.86);
    const booking = createBooking({
      id: item.ref,
      status: item.status,
      service_type: 'hotel',
      partner: item.partner,
      customer_name: item.name,
      phone: item.phone,
      email: item.email,
      city: 'Mumbai',
      travel_date: item.travel,
      return_date: addDaysISO(item.travel, item.nights),
      pax: 2,
      destination: item.area,
      supplier: 'River & Sky stays',
      total_amount: item.total,
      base_amount: Math.round(item.total / 1.12),
      tax_amount: Math.round(item.total - item.total / 1.12),
      cost_amount: cost,
      commission_amount: item.total - cost,
      payment_status: item.paid ? 'paid' : 'unpaid',
      amount_paid: item.paid ? item.total : 0,
      due_date: addDaysISO(base, 2),
      meta: {
        hotel: {
          name: item.hotel,
          area: item.area,
          destination: item.area.split(', ').pop(),
          destinationCode: item.area.includes('Bali') ? 'DPS' : item.area.includes('Dubai') ? 'DXB' : 'COK',
          stars: 4,
          checkIn: item.travel,
          checkOut: addDaysISO(item.travel, item.nights),
          nights: item.nights,
          room: 'Deluxe Room',
          rooms: 1,
          guests: 2,
        },
      },
    });
    if (item.paid) {
      recordPayment({
        bookingId: booking.id, provider: 'razorpay', providerRef: `pay_DEMO${booking.id}`,
        amount: item.total, status: 'captured', method: 'netbanking', note: 'Demo seed payment',
      });
    }
  }

  for (const item of holidays) {
    const cost = Math.round(item.total * 0.83);
    const booking = createBooking({
      id: item.ref,
      status: item.status,
      service_type: 'holiday',
      partner: item.partner,
      customer_name: item.name,
      phone: item.phone,
      email: item.email,
      city: 'Mumbai',
      travel_date: item.travel,
      pax: item.pax,
      destination: item.pkg,
      supplier: 'River & Sky holidays',
      total_amount: item.total,
      base_amount: Math.round(item.total / 1.05),
      tax_amount: Math.round(item.total - item.total / 1.05),
      cost_amount: cost,
      commission_amount: item.total - cost,
      payment_status: item.paid ? 'paid' : 'unpaid',
      amount_paid: item.paid ? item.total : 0,
      due_date: addDaysISO(base, 3),
      meta: {
        package: {
          ...(PACKAGES.find((p) => p.title === item.pkg) || {
            title: item.pkg, nights: 4, days: 5, theme: 'Holiday', subtitle: '',
          }),
          travelDate: item.travel,
          pax: item.pax,
        },
      },
    });
    if (item.paid) {
      recordPayment({
        bookingId: booking.id, provider: 'razorpay', providerRef: `pay_DEMO${booking.id}`,
        amount: item.total, status: 'captured', method: 'card', note: 'Demo seed payment',
      });
    }
  }

  // Recompute payment flags and statuses from the payment ledger.
  for (const row of all('SELECT id FROM bookings')) {
    const captured = get(
      "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE booking_id = ? AND status = 'captured'",
      row.id
    );
    const booking = getBooking(row.id);
    const paid = Number(captured.paid) || 0;
    const total = Number(booking.total_amount) || 0;
    let paymentStatus = 'unpaid';
    if (paid > 0 && paid + 0.5 < total) paymentStatus = 'partial';
    if (paid + 0.5 >= total && total > 0) paymentStatus = 'paid';
    let status = booking.status;
    if (status === 'part_paid') status = 'part_paid';
    run(
      'UPDATE bookings SET amount_paid = ?, payment_status = ?, updated_at = ? WHERE id = ?',
      paid,
      paymentStatus,
      now(),
      row.id
    );
    if (booking.service_type === 'flight' && (status === 'confirmed' || status === 'part_paid') && !booking.pnr) {
      run('UPDATE bookings SET pnr = ?, supplier_ref = ? WHERE id = ?', itemPnr(row.id), itemPnr(row.id), row.id);
    }
  }

  createInquiry({
    name: 'Rhea Kapoor',
    phone: '9820099887',
    email: 'rhea.kapoor@example.com',
    destination: 'Maldives',
    travel_dates: 'Feb 2027, 5 nights',
    service: 'Honeymoon package',
    budget: '₹1.5–2L for two',
    message: 'Looking for an overwater villa with all-inclusive meals. Flexible on island.',
  });
  createInquiry({
    name: 'Sanjay Bhatia',
    phone: '9930011223',
    email: 'sanjay.bhatia@example.com',
    destination: 'Dubai',
    travel_dates: 'Jan 2027, 4 nights',
    service: 'Flights + hotel',
    budget: '₹1.2L for family of four',
    message: 'Need connecting rooms and airport transfers.',
  });

  setSetting('seeded', true);
  return true;
}

function itemPnr(seed) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[h % alphabet.length];
    h = Math.floor(h / alphabet.length) + 17;
  }
  return out;
}

seedIfEmpty();

module.exports = {
  db,
  now,
  all,
  get,
  run,
  setting,
  setSetting,
  logEvent,
  createBooking,
  updateBooking,
  getBooking,
  listBookings,
  recordPayment,
  updatePayment,
  recalcBooking,
  listPayments,
  paymentsFor,
  eventsFor,
  saveEmail,
  listEmails,
  createInquiry,
  listInquiries,
  stats,
  seedIfEmpty,
};
