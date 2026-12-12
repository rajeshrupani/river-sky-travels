'use strict';
const fs = require('node:fs');
const path = require('node:path');

const dataDir = path.join(__dirname, '..', 'data');
let removed = 0;
for (const name of ['river-sky.db', 'river-sky.db-shm', 'river-sky.db-wal']) {
  const file = path.join(dataDir, name);
  if (fs.existsSync(file)) {
    fs.rmSync(file, { force: true });
    removed += 1;
    console.log(`Removed ${name}`);
  }
}
if (!removed) console.log('No database files found.');
console.log('Start the server to create a fresh database and seed the demo bookings.');
