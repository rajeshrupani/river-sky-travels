'use strict';

/**
 * End-to-end smoke test against a running local server.
 * Usage: node scripts/smoke.js [baseUrl]
 */
const base = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, '');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function pick(html, regex, label) {
  const match = html.match(regex);
  assert(match, `Could not find ${label}`);
  return match[1];
}

async function get(path) {
  const response = await fetch(`${base}${path}`);
  return { response, text: await response.text() };
}

async function post(path, fields, headers = {}) {
  const response = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    body: new URLSearchParams(fields).toString(),
    redirect: 'manual',
  });
  return { response, text: await response.text() };
}

(async () => {
  const results = [];
  const check = async (name, fn) => {
    try {
      const detail = await fn();
      results.push({ name, ok: true, detail });
      console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`);
    } catch (error) {
      results.push({ name, ok: false, detail: error.message });
      console.log(`FAIL  ${name} — ${error.message}`);
    }
  };

  let flightSearch;
  await check('home page', async () => {
    const { response, text } = await get('/');
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('Explore more'), 'hero copy missing');
    assert(text.includes('search-panel'), 'search panel missing');
    return `${Math.round(text.length / 1024)} kB`;
  });

  await check('flight search results', async () => {
    const { response, text } = await get('/flights?from=BOM&to=DXB&date=2027-01-15&adults=2&children=0&infants=0&cabin=economy');
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('flight-card'), 'no flight cards');
    assert(text.includes('DXB'), 'destination missing');
    flightSearch = {
      offerId: pick(text, /name="offerId" value="([^"]+)"/, 'offer id'),
      fare: pick(text, /name="fare" value="([^"]+)"/, 'fare code'),
    };
    return `${flightSearch.offerId} ${flightSearch.fare}`;
  });

  let payRef;
  await check('flight quote → booking → payment page', async () => {
    const selected = await post('/select', {
      type: 'flight',
      from: 'BOM',
      to: 'DXB',
      date: '2027-01-15',
      returnDate: '',
      cabin: 'economy',
      offerId: flightSearch.offerId,
      fare: flightSearch.fare,
      adults: '2',
      children: '0',
      infants: '0',
    });
    assert(selected.response.status === 303, `select status ${selected.response.status}`);
    const bookPath = selected.response.headers.get('location');
    assert(bookPath.startsWith('/book?q='), `unexpected redirect ${bookPath}`);
    const book = await get(bookPath);
    assert(book.response.status === 200, `book status ${book.response.status}`);
    assert(book.text.includes('Traveller details'), 'booking form missing');
    const quoteId = pick(book.text, /name="q" value="([^"]+)"/, 'quote id');
    const created = await post('/book', {
      q: quoteId,
      pax_name_0: 'Smoke Test',
      pax_name_1: 'Second Traveller',
      pax_dob_0: '1990-01-01',
      pax_dob_1: '1992-02-02',
      pax_gender_0: 'M',
      pax_gender_1: 'F',
      email: 'smoke@example.com',
      phone: '9820011122',
      city: 'Mumbai',
      whatsapp: 'yes',
      company: '',
      gstin: '',
      notes: 'Automated smoke test',
      terms: 'yes',
    });
    assert(created.response.status === 303, `book status ${created.response.status}`);
    const payPath = created.response.headers.get('location');
    assert(payPath.startsWith('/pay?ref=RS'), `unexpected pay redirect ${payPath}`);
    const pay = await get(payPath);
    assert(pay.response.status === 200, `pay status ${pay.response.status}`);
    assert(pay.text.includes('Complete your'), 'payment page heading missing');
    assert(pay.text.includes('Amount due'), 'amount due missing');
    payRef = payPath.split('=')[1];
    return payRef;
  });

  await check('preview payment → confirmed ticket', async () => {
    const paid = await post('/pay/demo', { ref: payRef });
    assert(paid.response.status === 303, `pay status ${paid.response.status}`);
    const ticketPath = paid.response.headers.get('location');
    assert(ticketPath.startsWith('/ticket?ref='), `unexpected redirect ${ticketPath}`);
    const ticket = await get(ticketPath);
    assert(ticket.response.status === 200, `ticket status ${ticket.response.status}`);
    assert(ticket.text.includes('E-ticket'), 'e-ticket missing');
    assert(ticket.text.includes('Booking confirmed'), 'confirmation missing');
    assert(/PNR/.test(ticket.text), 'PNR missing');
    return payRef;
  });

  await check('invoice renders', async () => {
    const { response, text } = await get(`/invoice?ref=${payRef}`);
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('Invoice'), 'invoice heading missing');
    assert(text.includes('Smoke Test'), 'customer missing');
    return 'ok';
  });

  await check('manage booking lookup', async () => {
    const { response, text } = await get(`/manage?ref=${payRef}&contact=9820011122`);
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('booking found'), 'booking not found in manage');
    return 'ok';
  });

  await check('hotel search + quote', async () => {
    const { response, text } = await get('/hotels?dest=DPS&checkIn=2027-02-10&checkOut=2027-02-14&rooms=1&guests=2');
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('hotel-card'), 'no hotel cards');
    const hotelId = pick(text, /name="hotelId" value="([^"]+)"/, 'hotel id');
    const dest = pick(text, /name="dest" value="([^"]+)"/, 'dest');
    const checkIn = pick(text, /name="checkIn" value="([^"]+)"/, 'check in');
    const checkOut = pick(text, /name="checkOut" value="([^"]+)"/, 'check out');
    const selected = await post('/select', {
      type: 'hotel', dest, hotelId, roomIndex: '0', checkIn, checkOut, rooms: '1', guests: '2',
    });
    assert(selected.response.status === 303, `select status ${selected.response.status}`);
    assert(selected.response.headers.get('location').startsWith('/book?q='), 'hotel quote redirect missing');
    return hotelId;
  });

  await check('holiday detail + quote', async () => {
    const { response, text } = await get('/holidays/bali-6n-honeymoon');
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('Bali for Two'), 'package title missing');
    const selected = await post('/select', { type: 'holiday', slug: 'bali-6n-honeymoon', pax: '2' });
    assert(selected.response.status === 303, `select status ${selected.response.status}`);
    return 'ok';
  });

  await check('admin login and dashboard', async () => {
    const login = await post('/admin/login', { password: 'change-me-now' });
    assert(login.response.status === 303, `login status ${login.response.status}`);
    const cookie = login.response.headers.get('set-cookie');
    assert(cookie && cookie.includes('rs_admin='), 'admin cookie missing');
    const response = await fetch(`${base}/admin`, { headers: { Cookie: cookie.split(';')[0] } });
    const text = await response.text();
    assert(response.status === 200, `admin status ${response.status}`);
    assert(text.includes('Recent bookings'), 'dashboard missing');
    assert(text.includes(payRef), 'new booking not visible in admin');
    return 'ok';
  });

  await check('csv export', async () => {
    const login = await post('/admin/login', { password: 'change-me-now' });
    const cookie = login.response.headers.get('set-cookie').split(';')[0];
    const response = await fetch(`${base}/api/admin/export.csv`, { headers: { Cookie: cookie } });
    const text = await response.text();
    assert(response.status === 200, `status ${response.status}`);
    assert(text.includes('Booking Ref'), 'csv header missing');
    assert(text.includes(payRef), 'booking missing from csv');
    return `${text.split('\n').length} rows`;
  });

  await check('gmail ingest endpoint', async () => {
    const response = await fetch(`${base}/api/ingest/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-ingest-secret': 'change-this-ingest-secret' },
      body: JSON.stringify({
        account: 'harsh',
        message_id: `smoke-${Date.now()}`,
        subject: 'Booking confirmed — PNR AB12CD — Mumbai to Dubai',
        from: 'noreply@makemytrip.com',
        text: 'Your booking is confirmed. PNR: AB12CD. BOM to DXB on 18 Mar 2027. Total INR 24,600.',
      }),
    });
    const data = await response.json();
    assert(response.status === 200, `status ${response.status}`);
    assert(data.parsed && data.parsed.pnr === 'AB12CD', 'PNR not parsed');
    assert(data.parsed.amount === 24600, `amount parsed as ${data.parsed.amount}`);
    return `parsed ${data.parsed.service}`;
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('Failures:', failed.map((f) => `${f.name}: ${f.detail}`).join(' | '));
    process.exitCode = 1;
  }
})();
