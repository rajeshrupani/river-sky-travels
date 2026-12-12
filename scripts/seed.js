'use strict';
const db = require('../lib/db');

const created = db.seedIfEmpty();
console.log(created ? 'Demo data seeded.' : 'Database already has data; nothing to seed.');
console.log(`Bookings: ${db.stats().bookings}`);
