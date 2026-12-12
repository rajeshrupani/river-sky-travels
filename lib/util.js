'use strict';

const crypto = require('node:crypto');

const IST = 'Asia/Kolkata';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00+05:30`);
  }
  return new Date(value);
}

function isoDate(value = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(toDate(value));
}

function addDays(value, days) {
  const date = new Date(toDate(value).getTime());
  date.setUTCDate(date.getUTCDate() + Number(days || 0));
  return date;
}

function addDaysISO(value, days) {
  return isoDate(addDays(value, days));
}

function fmtDate(value, opts = {}) {
  if (!value) return '—';
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '—';
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: IST, day: '2-digit' }).format(date);
  const month = new Intl.DateTimeFormat('en-GB', { timeZone: IST, month: 'short' }).format(date);
  const year = new Intl.DateTimeFormat('en-GB', { timeZone: IST, year: 'numeric' }).format(date);
  if (opts.short) return `${day} ${month}`;
  if (opts.noYear) return `${day} ${month}`;
  return `${day} ${month} ${year}`;
}

function fmtTime(value) {
  if (!value) return '—';
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: IST,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function fmtDateTime(value) {
  return `${fmtDate(value)} · ${fmtTime(value)}`;
}

function weekday(value) {
  return weekdayName(value);
}

function weekdayName(value) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '';
  const short = new Intl.DateTimeFormat('en-GB', { timeZone: IST, weekday: 'short' }).format(date);
  return short;
}

function money(value) {
  const n = Number(value) || 0;
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n))}`;
}

function money2(value) {
  const n = Number(value) || 0;
  return `₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
}

function duration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
}

function nights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1;
  const a = toDate(checkIn).getTime();
  const b = toDate(checkOut).getTime();
  return Math.max(1, Math.round((b - a) / 86400000));
}

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function randomId(length = 7, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function bookingRef() {
  return `RS${randomId(6)}`;
}

function pnr() {
  return randomId(6, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseCookies(header = '') {
  const out = {};
  for (const part of String(header).split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

function hmac(secret, value) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCSV(headers, rows) {
  const head = headers.map((h) => csvCell(h.label ?? h)).join(',');
  const body = rows
    .map((row) => headers.map((h) => csvCell(row[h.key ?? h])).join(','))
    .join('\n');
  return `${head}\n${body}`;
}

function initials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function titleCase(text) {
  return String(text || '').replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
}

function timeAgo(value) {
  const then = toDate(value).getTime();
  if (!Number.isFinite(then)) return '';
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function sum(list, fn = (x) => x) {
  return list.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);
}

module.exports = {
  IST,
  MONTHS,
  esc,
  toDate,
  isoDate,
  addDays,
  addDaysISO,
  fmtDate,
  fmtTime,
  fmtDateTime,
  weekday,
  weekdayName,
  money,
  money2,
  duration,
  nights,
  hashString,
  mulberry32,
  pick,
  randomId,
  bookingRef,
  pnr,
  slugify,
  parseCookies,
  hmac,
  safeEqual,
  toCSV,
  initials,
  clamp,
  titleCase,
  timeAgo,
  sum,
};
