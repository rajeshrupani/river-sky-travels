'use strict';

const base = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, '');

function pick(html, regex) {
  const match = html.match(regex);
  if (!match) throw new Error(`missing ${regex}`);
  return match[1];
}

async function get(path) {
  const response = await fetch(base + path);
  return { response, text: await response.text() };
}

async function post(path, fields) {
  const response = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
    redirect: 'manual',
  });
  return { response, text: await response.text() };
}

async function complete(path, names, extra = {}) {
  const book = await get(path);
  if (book.response.status !== 200) throw new Error(`book page ${book.response.status}`);
  const q = pick(book.text, /name="q" value="([^"]+)"/);
  const fields = {
    q,
    email: 'extra@example.com',
    phone: '9820011199',
    city: 'Mumbai',
    whatsapp: 'yes',
    terms: 'yes',
    notes: 'Extra smoke test',
    ...extra,
  };
  names.forEach((name, index) => { fields[`pax_name_${index}`] = name; });
  const created = await post('/book', fields);
  if (created.response.status !== 303) throw new Error(`book status ${created.response.status}: ${created.text.slice(0, 120)}`);
  const payPath = created.response.headers.get('location');
  const paid = await post('/pay/demo', { ref: payPath.split('=')[1] });
  if (paid.response.status !== 303) throw new Error(`pay status ${paid.response.status}`);
  const ticket = await get(paid.response.headers.get('location'));
  if (ticket.response.status !== 200) throw new Error(`ticket ${ticket.response.status}`);
  return payPath.split('=')[1];
}

(async () => {
  const hotels = await get('/hotels?dest=DPS&checkIn=2027-02-10&checkOut=2027-02-14&rooms=1&guests=2');
  const hotelId = pick(hotels.text, /name="hotelId" value="([^"]+)"/);
  const selected = await post('/select', {
    type: 'hotel', dest: 'DPS', hotelId, roomIndex: '0',
    checkIn: '2027-02-10', checkOut: '2027-02-14', rooms: '1', guests: '2',
  });
  const hotelRef = await complete(selected.response.headers.get('location'), ['Hotel Guest One', 'Hotel Guest Two']);
  console.log('PASS hotel checkout', hotelRef);

  const holiday = await post('/select', { type: 'holiday', slug: 'kerala-5n-backwaters', pax: '2' });
  const holidayRef = await complete(holiday.response.headers.get('location'), ['Holiday Guest One', 'Holiday Guest Two'], { travel_date: '2027-03-10' });
  console.log('PASS holiday checkout', holidayRef);

  const voucher = await get(`/ticket?ref=${hotelRef}`);
  if (!voucher.text.includes('Stay voucher')) throw new Error('hotel voucher missing');
  console.log('PASS hotel voucher');

  const holTicket = await get(`/ticket?ref=${holidayRef}`);
  if (!holTicket.text.includes('Holiday confirmation')) throw new Error('holiday confirmation missing');
  console.log('PASS holiday confirmation');
})().catch((error) => {
  console.error('FAIL', error.message);
  process.exitCode = 1;
});
