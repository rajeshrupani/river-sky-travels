'use strict';

const db = require('./db');
const { randomId } = require('./util');

const QUOTE_TTL_MINUTES = 40;

function createQuote(type, payload) {
  const id = `q_${randomId(12, 'abcdefghijklmnopqrstuvwxyz0123456789')}`;
  const created = new Date();
  const expires = new Date(created.getTime() + QUOTE_TTL_MINUTES * 60000);
  db.run(
    'INSERT INTO quotes (id, type, payload, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    id,
    type,
    JSON.stringify(payload),
    created.toISOString(),
    expires.toISOString()
  );
  return id;
}

function getQuote(id) {
  if (!id) return null;
  const row = db.get('SELECT * FROM quotes WHERE id = ?', String(id));
  if (!row) return null;
  let payload = {};
  try {
    payload = JSON.parse(row.payload);
  } catch {
    return null;
  }
  return {
    id: row.id,
    type: row.type,
    payload,
    created_at: row.created_at,
    expires_at: row.expires_at,
    expired: new Date(row.expires_at).getTime() < Date.now(),
  };
}

function pruneQuotes() {
  db.run("DELETE FROM quotes WHERE expires_at < datetime('now', '-1 day')");
}

module.exports = { createQuote, getQuote, pruneQuotes, QUOTE_TTL_MINUTES };
