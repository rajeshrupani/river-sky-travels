'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');
const db = require('./lib/db');
const {
  esc, money, isoDate, addDaysISO, fmtDate, fmtTime, parseCookies, hmac, safeEqual,
  randomId, clamp, toCSV,
} = require('./lib/util');
const { searchFlights, filterOffers, offersByAirline, CABINS } = require('./lib/flights');
const { searchHotels } = require('./lib/hotels');
const { listPackages, getPackage } = require('./lib/holidays');
const { createQuote, getQuote } = require('./lib/quotes');
const payments = require('./lib/payments');
const { parseTicketEmail } = require('./lib/emailParse');

const { homePage } = require('./views/home');
const { flightsPage } = require('./views/flights');
const { hotelsPage } = require('./views/hotels');
const { holidaysPage, holidayPage } = require('./views/holidays');
const {
  bookingPage, payPage, ticketPage, invoicePage, managePage, assistedPage,
} = require('./views/booking');
const { aboutPage, servicesPage, destinationsPage, contactPage, legalPage, notFoundPage } = require('./views/static');
const {
  adminLoginPage, adminDashboard, adminBookingsPage, adminBookingPage,
  adminPaymentsPage, adminEmailsPage, adminInquiriesPage,
} = require('./views/admin');
const { layout } = require('./lib/ui');

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  const payload = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  const secure = config.production || config.siteUrl.startsWith('https://');
  res.writeHead(status, {
    'Content-Length': payload.length,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    ...(secure ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
    ...headers,
  });
  res.end(payload);
}

function html(res, body, status = 200, headers = {}) {
  send(res, status, body, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
}

function json(res, data, status = 200) {
  send(res, status, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8' });
}

function redirect(res, location, status = 303) {
  res.writeHead(status, { Location: location, 'Cache-Control': 'no-store' });
  res.end();
}

function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limit) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseForm(body) {
  const params = new URLSearchParams(body || '');
  const out = {};
  for (const [key, value] of params.entries()) {
    if (out[key] === undefined) out[key] = value;
    else if (Array.isArray(out[key])) out[key].push(value);
    else out[key] = [out[key], value];
  }
  return out;
}

function adminCookie() {
  const expires = Date.now() + config.admin.sessionHours * 3600000;
  const signature = hmac(config.admin.sessionSecret, String(expires));
  return `${expires}.${signature}`;
}

function isAdmin(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const raw = cookies[config.admin.cookieName];
  if (!raw) return false;
  const [expires, signature] = raw.split('.');
  if (!expires || !signature) return false;
  if (Number(expires) < Date.now()) return false;
  return safeEqual(hmac(config.admin.sessionSecret, expires), signature);
}

// Behind a proxy every visitor shares the proxy's socket address. Use the header
// the host is known to set; for a comma-separated list take the last entry, which
// the nearest proxy added, because earlier entries can be forged by the visitor.
function clientIp(req) {
  const socketIp = req.socket.remoteAddress || 'unknown';
  if (!config.clientIpHeader) return socketIp;
  const value = String(req.headers[config.clientIpHeader] || '').split(',').pop().trim();
  return value || socketIp;
}

const loginAttempts = new Map();
function rateLimited(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > 15 * 60000) {
    loginAttempts.delete(ip);
    return false;
  }
  return entry.count >= 6;
}
function recordAttempt(ip) {
  const entry = loginAttempts.get(ip) || { first: Date.now(), count: 0 };
  entry.count += 1;
  loginAttempts.set(ip, entry);
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function validDate(value, fallback) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const date = new Date(`${value}T12:00:00+05:30`);
  return Number.isNaN(date.getTime()) ? fallback : value;
}

function intParam(value, fallback, min = 0, max = 9) {
  return clamp(Math.round(Number(value) || fallback), min, max);
}

function safeRef(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
}

function flightSearchFromQuery(params) {
  let from = String(params.get('from') || 'BOM').toUpperCase();
  let to = String(params.get('to') || 'DXB').toUpperCase();
  if (from === to) to = from === 'DXB' ? 'BOM' : 'DXB';
  const date = validDate(params.get('date'), addDaysISO(new Date(), 21));
  const returnDate = validDate(params.get('returnDate'), null);
  return {
    from,
    to,
    date,
    returnDate: returnDate && returnDate > date ? returnDate : null,
    adults: intParam(params.get('adults'), 2, 1, 9),
    children: intParam(params.get('children'), 0, 0, 6),
    infants: intParam(params.get('infants'), 0, 0, 4),
    cabin: CABINS[params.get('cabin')] ? params.get('cabin') : 'economy',
    month: params.get('month') || '',
  };
}

// Without a connected supplier, flight and hotel searches become enquiries.
function flightEnquiry(query) {
  const { AIRPORT_BY_CODE } = require('./lib/catalog');
  const hasRoute = query.get('from') || query.get('to');
  const search = flightSearchFromQuery(query);
  const place = (code) => (AIRPORT_BY_CODE[code] ? `${AIRPORT_BY_CODE[code].city} (${code})` : code);
  const details = [];
  if (search.returnDate) details.push(`Return: ${search.returnDate}`);
  if (query.get('cabin')) details.push(`Cabin: ${search.cabin}`);
  if (search.children || search.infants) details.push(`${search.adults} adults, ${search.children} children, ${search.infants} infants`);
  return assistedPage({
    enquiry: 'flight',
    prefill: {
      service: 'Flight',
      route: hasRoute ? `${place(search.from)} → ${place(search.to)}` : '',
      travel_date: validDate(query.get('date'), ''),
      pax: search.adults + search.children + search.infants,
      message: details.join(' · '),
    },
  });
}

function hotelEnquiry(query) {
  const { DEST_BY_CODE } = require('./lib/catalog');
  const code = String(query.get('dest') || '').toUpperCase();
  const details = [];
  const checkOut = validDate(query.get('checkOut'), '');
  if (checkOut) details.push(`Check-out: ${checkOut}`);
  if (query.get('rooms')) details.push(`Rooms: ${intParam(query.get('rooms'), 1, 1, 5)}`);
  return assistedPage({
    enquiry: 'hotel',
    prefill: {
      service: 'Hotel',
      route: DEST_BY_CODE[code]?.name || DEST_BY_CODE[code]?.city || code,
      travel_date: validDate(query.get('checkIn'), ''),
      pax: intParam(query.get('guests'), 2, 1, 12),
      message: details.join(' · '),
    },
  });
}

function enquiryPage(title, message, href = '/', label = 'Back to home') {
  const body = `<section class="notfound"><div class="shell"><p class="eyebrow"><span></span>One moment</p><h1>${esc(title)}</h1><p>${esc(message)}</p><div class="notfound-actions"><a class="btn btn--primary" href="${href}">${esc(label)}</a><a class="btn btn--outline" href="/contact">Talk to the desk</a></div></div></section>`;
  return layout({ title, description: message, body, active: '' });
}

function bookingFromQuote(quote, form) {
  const payload = quote.payload;
  const names = [];
  const count = quote.type === 'flight'
    ? payload.search.adults + payload.search.children + payload.search.infants
    : quote.type === 'hotel'
      ? Number(payload.search.guests) || 1
      : Number(payload.pax) || 1;
  for (let i = 0; i < count; i += 1) {
    const name = String(form[`pax_name_${i}`] || '').trim();
    if (!name) throw new Error(`Please enter the full name for traveller ${i + 1}.`);
    let type = 'Adult';
    if (quote.type === 'flight') {
      if (i >= payload.search.adults + payload.search.children) type = 'Infant';
      else if (i >= payload.search.adults) type = 'Child';
    } else if (quote.type === 'hotel') type = 'Guest';
    else type = 'Traveller';
    names.push({
      name,
      type,
      dob: form[`pax_dob_${i}`] || '',
      gender: form[`pax_gender_${i}`] || '',
    });
  }

  const email = String(form.email || '').trim();
  const phone = String(form.phone || '').replace(/[^\d+]/g, '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Please enter a valid email address.');
  if (phone.replace(/\D/g, '').length < 10) throw new Error('Please enter a valid mobile number.');
  if (form.terms !== 'yes') throw new Error('Please accept the terms and cancellation policy.');

  const gst = { company: String(form.company || '').trim(), gstin: String(form.gstin || '').trim().toUpperCase() };
  const contact = { email, phone, city: String(form.city || '').trim(), whatsapp: form.whatsapp === 'yes' };
  const totals = payload.totals;
  const partner = quote.type === 'flight' ? 'Harsh Rupani' : 'Sahil Ahuja';

  if (quote.type === 'flight') {
    const travelDate = payload.search.date;
    return {
      service_type: 'flight',
      partner,
      customer_name: names[0].name,
      phone,
      email,
      city: contact.city,
      travel_date: travelDate,
      pax: count,
      destination: `${payload.offer.fromCity} → ${payload.offer.toCity}`,
      supplier: payload.offer.airline,
      total_amount: totals.total,
      base_amount: totals.base_amount,
      tax_amount: totals.tax_amount,
      fee_amount: totals.fee_amount,
      discount: totals.discount,
      cost_amount: totals.cost_amount,
      commission_amount: totals.total - totals.cost_amount,
      due_date: isoDate(new Date()),
      notes: String(form.notes || '').trim(),
      meta: { offer: payload.offer, fare: payload.fare, search: payload.search, passengers: names, contact, gst },
    };
  }
  if (quote.type === 'hotel') {
    const hotel = payload.hotel;
    return {
      service_type: 'hotel',
      partner,
      customer_name: names[0].name,
      phone,
      email,
      city: contact.city,
      travel_date: payload.search.checkIn,
      return_date: payload.search.checkOut,
      pax: count,
      destination: `${hotel.name} · ${hotel.destination}`,
      supplier: 'River & Sky stays',
      total_amount: totals.total,
      base_amount: totals.base_amount,
      tax_amount: totals.tax_amount,
      fee_amount: 0,
      discount: 0,
      cost_amount: totals.cost_amount,
      commission_amount: totals.total - totals.cost_amount,
      due_date: isoDate(new Date()),
      notes: String(form.notes || '').trim(),
      meta: {
        hotel: {
          ...hotel,
          room: payload.room.name,
          rooms: payload.search.rooms,
          guests: payload.search.guests,
          checkIn: payload.search.checkIn,
          checkOut: payload.search.checkOut,
          nights: payload.search.nights,
        },
        room: payload.room,
        search: payload.search,
        passengers: names,
        contact,
        gst,
      },
    };
  }
  const holidayDate = validDate(form.travel_date, '');
  if (!holidayDate) throw new Error('Please choose a travel date for the holiday.');
  return {
    service_type: 'holiday',
    partner,
    customer_name: names[0].name,
    phone,
    email,
    city: contact.city,
    travel_date: holidayDate,
    pax: count,
    destination: payload.pkg.title,
    supplier: 'River & Sky holidays',
    total_amount: totals.total,
    base_amount: totals.base_amount,
    tax_amount: 0,
    fee_amount: 0,
    discount: 0,
    cost_amount: totals.cost_amount,
    commission_amount: totals.total - totals.cost_amount,
    due_date: isoDate(new Date()),
    notes: String(form.notes || '').trim(),
    meta: {
      package: { ...payload.pkg },
      search: { pax: count },
      passengers: names,
      contact,
      gst,
    },
  };
}

function csvExport() {
  const rows = db.listBookings({ limit: 5000 });
  const headers = [
    { key: 'id', label: 'Booking Ref' },
    { key: 'created_at', label: 'Created' },
    { key: 'status', label: 'Status' },
    { key: 'service_type', label: 'Service' },
    { key: 'source', label: 'Source' },
    { key: 'collection_route', label: 'Collection Route' },
    { key: 'partner', label: 'Partner' },
    { key: 'customer_name', label: 'Customer' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'destination', label: 'Destination' },
    { key: 'travel_date', label: 'Travel Date' },
    { key: 'pax', label: 'Pax' },
    { key: 'supplier', label: 'Supplier' },
    { key: 'pnr', label: 'PNR' },
    { key: 'total_amount', label: 'Total' },
    { key: 'amount_paid', label: 'Paid' },
    { key: 'balance', label: 'Balance' },
    { key: 'cost_amount', label: 'Cost' },
    { key: 'commission_amount', label: 'Commission' },
    { key: 'payment_status', label: 'Payment Status' },
    { key: 'due_date', label: 'Due Date' },
    { key: 'notes', label: 'Notes' },
  ];
  return toCSV(headers, rows);
}

function icsFor(booking) {
  const meta = booking.meta || {};
  let start;
  let end;
  let summary;
  let location;
  if (booking.service_type === 'flight' && meta.offer) {
    start = new Date(meta.offer.depart);
    end = new Date(meta.offer.arrive);
    summary = `Flight ${meta.offer.airline} ${meta.offer.flightNo} · ${meta.offer.from} → ${meta.offer.to}`;
    location = `${meta.offer.from} airport`;
  } else if (booking.service_type === 'hotel' && meta.hotel) {
    start = new Date(`${meta.hotel.checkIn}T14:00:00+05:30`);
    end = new Date(`${meta.hotel.checkOut}T11:00:00+05:30`);
    summary = `Stay at ${meta.hotel.name}`;
    location = meta.hotel.area;
  } else {
    start = new Date(`${booking.travel_date}T09:00:00+05:30`);
    end = new Date(start.getTime() + 86400000);
    summary = `Trip: ${booking.destination}`;
    location = booking.destination;
  }
  const fmt = (date) => `${date.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//River Sky Travels//EN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@riverandskytravels.in`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${summary.replace(/[,;]/g, ' ')}`,
    `LOCATION:${String(location || '').replace(/[,;]/g, ' ')}`,
    `DESCRIPTION:Booking ${booking.id} · ${config.brand.name}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

async function handle(req, res) {
  const url = new URL(req.url, config.siteUrl);
  const pathname = decodeURIComponent(url.pathname);
  const method = req.method || 'GET';
  const query = url.searchParams;
  const isPost = method === 'POST';

  if (/^\/(admin|pay|ticket|invoice|manage)/.test(pathname) || pathname.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }

  if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') {
    return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD, POST' });
  }

  // Static assets
  if (pathname.startsWith('/assets/') || pathname === '/favicon.svg' || pathname === '/robots.txt' || pathname === '/sitemap.xml') {
    return serveStatic(pathname, res);
  }

  if (pathname === '/healthz') {
    return json(res, {
      ok: true,
      mode: config.demo ? 'preview' : 'live',
      provider: config.payments.provider,
      gateway: config.payments.label,
      time: new Date().toISOString(),
    });
  }

  // Admin authentication gate
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!isAdmin(req)) return redirect(res, '/admin/login');
  }
  if (pathname.startsWith('/api/admin') && !isAdmin(req)) {
    return json(res, { error: 'unauthorized' }, 401);
  }

  if (pathname === '/robots.txt') return;
  if (pathname === '/sitemap.xml') return;

  // ----- GET pages -----
  if (method === 'GET' || method === 'HEAD') {
    if (pathname === '/') return html(res, homePage());

    if (pathname === '/flights') {
      if (!config.sampleMode) return html(res, flightEnquiry(query));
      const search = flightSearchFromQuery(query);
      const result = searchFlights({ ...search, pax: search.adults + search.children + search.infants });
      const filters = {
        stops: query.get('stops') || '',
        window: query.get('window') || '',
        airline: query.getAll('airline').join(','),
        maxPrice: query.get('maxPrice') || '',
        sort: query.get('sort') || 'price',
      };
      const offers = filterOffers(result.offers, filters);
      const airlines = offersByAirline(result.offers);
      return html(res, flightsPage({ search, offers, filters, meta: result.meta, airlines }));
    }

    if (pathname === '/hotels') {
      if (!config.sampleMode) return html(res, hotelEnquiry(query));
      const search = {
        dest: String(query.get('dest') || 'DXB').toUpperCase(),
        checkIn: validDate(query.get('checkIn'), addDaysISO(new Date(), 14)),
        checkOut: validDate(query.get('checkOut'), addDaysISO(new Date(), 17)),
        rooms: intParam(query.get('rooms'), 1, 1, 5),
        guests: intParam(query.get('guests'), 2, 1, 12),
      };
      if (search.checkOut <= search.checkIn) search.checkOut = addDaysISO(search.checkIn, 2);
      const result = searchHotels({ destination: search.dest, checkIn: search.checkIn, checkOut: search.checkOut, rooms: search.rooms, guests: search.guests });
      const filters = { stars: query.get('stars') || '', maxPrice: query.get('maxPrice') || '' };
      let hotels = result.hotels;
      if (filters.stars) hotels = hotels.filter((h) => String(h.stars) === filters.stars);
      if (filters.maxPrice) hotels = hotels.filter((h) => h.fromPrice <= Number(filters.maxPrice));
      return html(res, hotelsPage({ search, hotels, meta: result.meta, filters }));
    }

    if (pathname === '/holidays') {
      const filters = { theme: query.get('theme') || 'all', dest: query.get('dest') || '' };
      const packages = listPackages(filters);
      return html(res, holidaysPage({ packages, filters, search: {} }));
    }

    if (pathname.startsWith('/holidays/')) {
      const slug = pathname.split('/')[2];
      const pkg = getPackage(slug);
      if (!pkg) return html(res, notFoundPage(), 404);
      return html(res, holidayPage({ pkg, dest: require('./lib/catalog').DEST_BY_CODE[pkg.code], packages: listPackages() }));
    }

    if (pathname === '/destinations') return html(res, destinationsPage());
    if (pathname === '/about') return html(res, aboutPage());
    if (pathname === '/services') return html(res, servicesPage());
    if (pathname === '/contact') return html(res, contactPage({ sent: query.get('sent') === '1', service: query.get('service') || '' }));
    if (pathname === '/terms') return html(res, legalPage('terms'));
    if (pathname === '/privacy') return html(res, legalPage('privacy'));
    if (pathname === '/refund-policy') return html(res, legalPage('refund-policy'));
    if (pathname === '/assisted') {
      return html(res, assistedPage({
        prefill: {
          service: query.get('service') || 'Flight',
          route: query.get('route') || '',
          travel_date: query.get('date') || '',
        },
      }));
    }

    if (pathname === '/book') {
      const quote = getQuote(query.get('q'));
      if (!quote) return html(res, enquiryPage('This fare hold has expired', 'Search again to see current prices — or ask the desk to hold a fare manually.', '/flights', 'Search flights'), 410);
      if (quote.expired) return html(res, enquiryPage('This fare hold has expired', 'Fares are held for 40 minutes. Please search again to see current prices.', '/flights', 'Search flights'), 410);
      return html(res, bookingPage({ quote }));
    }

    if (pathname === '/pay') {
      const booking = db.getBooking(safeRef(query.get('ref')));
      if (!booking) return html(res, enquiryPage('Booking not found', 'Check the link or look up your booking with the reference and contact details.', '/manage', 'Find my booking'), 404);
      return html(res, payPage({ booking }));
    }

    if (pathname === '/pay/return') {
      const ref = safeRef(query.get('ref'));
      const booking = db.getBooking(ref);
      if (!booking) return html(res, enquiryPage('Booking not found', 'The payment reference did not match a booking.', '/manage', 'Find my booking'), 404);
      if (config.payments.provider !== 'cashfree') return redirect(res, `/pay?ref=${ref}`);
      const orderId = query.get('order_id') || query.get('cf_order_id') || '';
      try {
        await payments.verifyCashfreeReturn({ bookingId: ref, orderId });
        return redirect(res, `/ticket?ref=${ref}&paid=1`);
      } catch (error) {
        return html(res, payPage({ booking, error: error.message }), 402);
      }
    }

    if (pathname === '/ticket') {
      const booking = db.getBooking(safeRef(query.get('ref')));
      if (!booking) return html(res, enquiryPage('Booking not found', 'Check the link or look up your booking.', '/manage', 'Find my booking'), 404);
      return html(res, ticketPage({ booking }));
    }

    if (pathname === '/invoice') {
      const booking = db.getBooking(safeRef(query.get('ref')));
      if (!booking) return html(res, enquiryPage('Booking not found', 'Check the link or look up your booking.', '/manage', 'Find my booking'), 404);
      return html(res, invoicePage({ booking }));
    }

    if (pathname === '/manage') {
      const ref = safeRef(query.get('ref'));
      const contact = String(query.get('contact') || '').trim().toLowerCase();
      const contactDigits = contact.replace(/\D/g, '');
      if (!ref || !contact) return html(res, managePage({ query: { ref, contact: query.get('contact') || '' } }));
      const booking = db.getBooking(ref);
      const matches = booking && (
        booking.email.toLowerCase() === contact
        || (!contact.includes('@') && contactDigits.length >= 10
          && booking.phone.replace(/\D/g, '').slice(-10) === contactDigits.slice(-10))
      );
      return html(res, managePage({
        query: { ref, contact: query.get('contact') || '' },
        results: matches ? [booking] : [],
        searched: true,
        error: matches ? '' : 'No booking matched that reference and contact. Check the details and try again.',
      }));
    }

    if (pathname === '/admin/login') {
      if (isAdmin(req)) return redirect(res, '/admin');
      return html(res, adminLoginPage({}));
    }

    if (pathname === '/admin') {
      return html(res, adminDashboard({
        stats: db.stats(),
        recent: db.listBookings({ limit: 8 }),
        pendingPayments: db.listPayments({ status: 'verification_pending', limit: 6 }),
        inquiries: db.listInquiries(6),
        emails: db.listEmails({ status: 'needs_review', limit: 5 }),
      }));
    }

    if (pathname === '/admin/bookings') {
      const status = query.get('status') || 'all';
      const q = query.get('q') || '';
      return html(res, adminBookingsPage({ bookings: db.listBookings({ status, q, limit: 200 }), query: { status, q } }));
    }

    if (pathname.startsWith('/admin/bookings/')) {
      const ref = safeRef(pathname.split('/')[3]);
      const booking = db.getBooking(ref);
      if (!booking) return html(res, enquiryPage('Booking not found', 'That reference does not exist.', '/admin/bookings', 'All bookings'), 404);
      return html(res, adminBookingPage({ booking, payments: db.paymentsFor(ref), events: db.eventsFor(ref) }));
    }

    if (pathname === '/admin/payments') {
      return html(res, adminPaymentsPage({ payments: db.listPayments({ limit: 200 }) }));
    }
    if (pathname === '/admin/emails') {
      return html(res, adminEmailsPage({ emails: db.listEmails({ limit: 100 }) }));
    }
    if (pathname === '/admin/inquiries') {
      return html(res, adminInquiriesPage({ inquiries: db.listInquiries(200) }));
    }

    if (pathname === '/api/admin/export.csv') {
      return send(res, 200, csvExport(), {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="river-sky-bookings-${isoDate(new Date())}.csv"`,
        'Cache-Control': 'no-store',
      });
    }

    if (pathname.startsWith('/api/booking/') && pathname.endsWith('/ics')) {
      const ref = safeRef(pathname.split('/')[3]);
      const booking = db.getBooking(ref);
      if (!booking) return json(res, { error: 'not found' }, 404);
      return send(res, 200, icsFor(booking), {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="${booking.id}.ics"`,
      });
    }

    if (pathname === '/sitemap.xml' || pathname === '/robots.txt') return serveStatic(pathname, res);

    return html(res, notFoundPage(), 404);
  }

  // ----- POST -----
  if (!sameOrigin(req) && !pathname.startsWith('/api/webhooks/') && pathname !== '/api/ingest/email') {
    return send(res, 403, 'Cross-origin request blocked');
  }

  const contentType = req.headers['content-type'] || '';

  if (pathname === '/api/webhooks/razorpay') {
    const raw = await readBody(req);
    const signature = req.headers['x-razorpay-signature'];
    if (!payments.verifyWebhook(raw, signature)) return json(res, { error: 'invalid signature' }, 400);
    let event;
    try {
      event = JSON.parse(raw);
    } catch {
      return json(res, { error: 'invalid json' }, 400);
    }
    const result = payments.handleWebhook(event);
    return json(res, result);
  }

  if (pathname === '/api/webhooks/cashfree') {
    const raw = await readBody(req);
    const signature = req.headers['x-webhook-signature'];
    const timestamp = req.headers['x-webhook-timestamp'];
    if (!payments.verifyCashfreeWebhook(raw, signature, timestamp)) return json(res, { error: 'invalid signature' }, 400);
    let event;
    try {
      event = JSON.parse(raw);
    } catch {
      return json(res, { error: 'invalid json' }, 400);
    }
    const result = payments.handleCashfreeWebhook(event);
    return json(res, result);
  }

  if (pathname === '/api/ingest/email') {
    const secret = req.headers['x-ingest-secret'] || query.get('secret') || '';
    if (!safeEqual(config.ingest.secret, secret)) return json(res, { error: 'unauthorized' }, 401);
    let payload;
    try {
      payload = contentType.includes('application/json') ? JSON.parse(await readBody(req)) : parseForm(await readBody(req));
    } catch {
      return json(res, { error: 'invalid payload' }, 400);
    }
    const parsed = payload.parsed || parseTicketEmail({
      subject: payload.subject,
      text: payload.text || payload.snippet,
      html: payload.html,
      from: payload.from || payload.from_addr,
    });
    const id = db.saveEmail({
      account: payload.account || '',
      message_id: payload.message_id || payload.messageId || `apps-${randomId(16)}`,
      subject: payload.subject || '',
      from_addr: payload.from || payload.from_addr || '',
      received_at: payload.received_at || new Date().toISOString(),
      snippet: payload.snippet || String(payload.text || '').slice(0, 300),
      parsed,
    });
    return json(res, { ok: true, id, parsed });
  }

  const body = await readBody(req);
  const form = contentType.includes('application/json') ? JSON.parse(body || '{}') : parseForm(body);

  if (pathname === '/api/payments/order') {
    const booking = db.getBooking(safeRef(form.ref));
    if (!booking) return json(res, { error: 'booking not found' }, 404);
    if (booking.balance < 1) return json(res, { error: 'already paid' }, 400);
    try {
      const order = await payments.createOrder(booking, form.amount ? Math.min(Number(form.amount), booking.balance) : booking.balance);
      return json(res, order);
    } catch (error) {
      return json(res, { error: error.message }, 400);
    }
  }

  if (pathname === '/api/payments/verify') {
    try {
      const booking = await payments.verifyPayment({
        bookingId: safeRef(form.ref || form.bookingId),
        orderId: form.razorpay_order_id || form.orderId,
        paymentId: form.razorpay_payment_id || form.paymentId,
        signature: form.razorpay_signature || form.signature,
      });
      return json(res, { ok: true, booking });
    } catch (error) {
      return json(res, { error: error.message }, 400);
    }
  }

  if (pathname === '/select') {
    const type = form.type;
    if (!config.sampleMode && (type === 'flight' || type === 'hotel')) {
      return redirect(res, type === 'flight' ? '/flights' : '/hotels');
    }
    if (type === 'flight') {
      const search = {
        from: String(form.from || '').toUpperCase(),
        to: String(form.to || '').toUpperCase(),
        date: validDate(form.date, addDaysISO(new Date(), 21)),
        returnDate: validDate(form.returnDate, null),
        cabin: CABINS[form.cabin] ? form.cabin : 'economy',
      };
      const pax = {
        adults: intParam(form.adults, 1, 1, 9),
        children: intParam(form.children, 0, 0, 6),
        infants: intParam(form.infants, 0, 0, 4),
      };
      const result = searchFlights({ ...search, pax: pax.adults + pax.children + pax.infants, ...pax });
      const offer = result.offers.find((item) => item.id === form.offerId);
      if (!offer) return html(res, enquiryPage('That fare is no longer available', 'Search again to see current prices.', `/flights?${new URLSearchParams(form).toString()}`, 'Back to results'), 409);
      const totals = require('./lib/flights').computeFlightTotals(offer, form.fare, pax);
      const quoteId = createQuote('flight', {
        offer,
        fare: totals.fare,
        fareCode: form.fare,
        search: {
          ...search,
          ...pax,
          pax: pax.adults + pax.children + pax.infants,
          date: search.date,
        },
        totals,
      });
      return redirect(res, `/book?q=${quoteId}`);
    }
    if (type === 'hotel') {
      const searchResult = searchHotels({
        destination: form.dest,
        checkIn: validDate(form.checkIn, addDaysISO(new Date(), 14)),
        checkOut: validDate(form.checkOut, addDaysISO(new Date(), 17)),
        rooms: intParam(form.rooms, 1, 1, 5),
        guests: intParam(form.guests, 2, 1, 12),
      });
      const hotel = searchResult.hotels.find((item) => item.id === form.hotelId);
      if (!hotel) return html(res, enquiryPage('That room is no longer available', 'Search again to see current rates.', '/hotels', 'Back to hotels'), 409);
      const totals = require('./lib/hotels').computeHotelTotals(hotel, form.roomIndex, searchResult.meta.checkIn, searchResult.meta.checkOut, searchResult.meta.rooms);
      const quoteId = createQuote('hotel', {
        hotel,
        room: totals.room,
        search: searchResult.meta,
        totals,
      });
      return redirect(res, `/book?q=${quoteId}`);
    }
    if (type === 'holiday') {
      const pkg = getPackage(form.slug);
      if (!pkg) return html(res, notFoundPage(), 404);
      const totals = require('./lib/holidays').computeHolidayTotals(pkg, form.pax);
      const quoteId = createQuote('holiday', { pkg, pax: totals.pax, totals });
      return redirect(res, `/book?q=${quoteId}`);
    }
    return html(res, notFoundPage(), 404);
  }

  if (pathname === '/book') {
    const quote = getQuote(form.q);
    if (!quote || quote.expired) {
      return html(res, enquiryPage('This fare hold has expired', 'Search again to see current prices.', '/flights', 'Search flights'), 410);
    }
    if (!config.sampleMode && quote.type !== 'holiday') return redirect(res, quote.type === 'flight' ? '/flights' : '/hotels');
    try {
      const input = bookingFromQuote(quote, form);
      const booking = db.createBooking({ ...input, quote_id: quote.id });
      db.logEvent(booking.id, 'initiated', 'Booking started from website');
      return redirect(res, `/pay?ref=${booking.id}`);
    } catch (error) {
      return html(res, bookingPage({ quote, error: error.message, form }), 400);
    }
  }

  if (pathname === '/pay/demo') {
    if (config.payments.enabled || !config.sampleMode) return send(res, 403, 'Demo payments are disabled');
    const booking = db.getBooking(safeRef(form.ref));
    if (!booking) return send(res, 404, 'Booking not found');
    if (booking.balance < 1) return redirect(res, `/ticket?ref=${booking.id}`);
    db.recordPayment({
      bookingId: booking.id,
      provider: 'demo',
      providerRef: `pay_demo_${randomId(10)}`,
      amount: booking.balance,
      status: 'captured',
      method: 'preview',
      note: 'Preview mode payment',
    });
    db.logEvent(booking.id, 'payment_captured', 'Preview mode payment captured');
    db.recalcBooking(booking.id);
    return redirect(res, `/ticket?ref=${booking.id}`);
  }

  if (pathname === '/pay/manual') {
    const booking = db.getBooking(safeRef(form.ref));
    if (!booking) return send(res, 404, 'Booking not found');
    try {
      payments.markManualPayment(booking, {
        method: form.method === 'bank' ? 'bank' : 'upi',
        reference: String(form.reference || '').trim(),
        amount: Number(form.amount) || booking.balance,
        note: String(form.note || '').trim(),
      });
      return redirect(res, `/pay?ref=${booking.id}`);
    } catch (error) {
      return html(res, payPage({ booking, error: error.message }), 400);
    }
  }

  if (pathname === '/api/payments/manual') {
    const booking = db.getBooking(safeRef(form.ref));
    if (!booking) return json(res, { error: 'booking not found' }, 404);
    try {
      const updated = payments.markManualPayment(booking, {
        method: form.method === 'bank' ? 'bank' : 'upi',
        reference: form.reference,
        amount: Number(form.amount) || booking.balance,
        note: form.note,
      });
      return json(res, { ok: true, booking: updated });
    } catch (error) {
      return json(res, { error: error.message }, 400);
    }
  }

  if (pathname === '/contact') {
    const name = String(form.name || '').trim();
    const phone = String(form.phone || '').trim();
    if (!name || phone.replace(/\D/g, '').length < 10) {
      return html(res, contactPage({ service: form.service || '' }), 400);
    }
    db.createInquiry({
      name,
      phone,
      email: String(form.email || '').trim(),
      destination: String(form.destination || '').trim(),
      travel_dates: String(form.travel_dates || '').trim(),
      service: String(form.service || 'General').trim(),
      budget: String(form.budget || '').trim(),
      message: `${String(form.message || '').trim()}${form.pax ? ` · ${form.pax} traveller(s)` : ''}`.trim(),
      source: form.source || 'website',
    });
    return redirect(res, '/contact?sent=1');
  }

  if (pathname === '/assisted') {
    const name = String(form.name || '').trim();
    const phone = String(form.phone || '').trim();
    if (!name || phone.replace(/\D/g, '').length < 10) {
      return html(res, assistedPage({ prefill: form }), 400);
    }
    db.createInquiry({
      name,
      phone,
      email: String(form.email || '').trim(),
      destination: String(form.route || '').trim(),
      travel_dates: String(form.travel_date || '').trim(),
      service: `${String(form.service || 'Flight').trim()} · assisted`,
      budget: String(form.budget || '').trim(),
      message: `${form.pax ? `${intParam(form.pax, 1, 1, 20)} traveller(s). ` : ''}${String(form.message || '').trim()}`.trim(),
      source: 'assisted',
    });
    return html(res, assistedPage({ prefill: form, sent: true }));
  }

  if (pathname === '/admin/login') {
    const ip = clientIp(req);
    if (rateLimited(ip)) return html(res, adminLoginPage({ error: 'Too many attempts. Try again in 15 minutes.' }), 429);
    recordAttempt(ip);
    const password = String(form.password || '');
    if (!safeEqual(password, config.admin.password)) {
      return html(res, adminLoginPage({ error: 'That password is not right.' }), 401);
    }
    loginAttempts.delete(ip);
    res.writeHead(303, {
      Location: '/admin',
      'Set-Cookie': `${config.admin.cookieName}=${adminCookie()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${config.admin.sessionHours * 3600}${config.production ? '; Secure' : ''}`,
    });
    res.end();
    return;
  }

  if (pathname === '/admin/logout') {
    res.writeHead(303, {
      Location: '/admin/login',
      'Set-Cookie': `${config.admin.cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`,
    });
    res.end();
    return;
  }

  if (pathname.startsWith('/admin/booking/')) {
    const parts = pathname.split('/');
    const ref = safeRef(parts[3]);
    const action = parts[4];
    const booking = db.getBooking(ref);
    if (!booking) return send(res, 404, 'Booking not found');
    if (action === 'mark-paid') {
      const amount = booking.balance;
      if (amount > 0) {
        db.recordPayment({
          bookingId: ref,
          provider: form.method || 'manual',
          providerRef: form.reference || `manual-${randomId(6)}`,
          amount,
          status: 'captured',
          method: form.method || 'bank',
          note: 'Marked received by ops',
        });
        db.logEvent(ref, 'payment_captured', `${money(amount)} marked received by ops`);
        db.recalcBooking(ref);
      }
      return redirect(res, `/admin/bookings/${ref}`);
    }
    if (action === 'status') {
      db.updateBooking(ref, { status: form.status });
      db.logEvent(ref, 'status', `Status changed to ${form.status}`);
      return redirect(res, `/admin/bookings/${ref}`);
    }
    if (action === 'link') {
      try {
        const link = await payments.createPaymentLink(booking, booking.balance);
        db.logEvent(ref, 'payment_link', `Payment link: ${link.url}`);
      } catch (error) {
        db.logEvent(ref, 'payment_link_failed', error.message);
      }
      return redirect(res, `/admin/bookings/${ref}`);
    }
  }

  if (pathname.startsWith('/admin/payment/')) {
    const parts = pathname.split('/');
    const paymentId = parts[3];
    const action = parts[4];
    try {
      if (action === 'verify') payments.confirmManualPayment(paymentId);
      if (action === 'reject') payments.rejectManualPayment(paymentId);
    } catch (error) {
      // ignore and return to the list
    }
    return redirect(res, '/admin/payments');
  }

  if (pathname.startsWith('/admin/emails/')) {
    const parts = pathname.split('/');
    const id = parts[3];
    const action = parts[4];
    const email = db.get('SELECT * FROM emails WHERE id = ?', id);
    if (!email) return send(res, 404, 'Email not found');
    if (action === 'ignore') {
      db.run("UPDATE emails SET status = 'ignored' WHERE id = ?", id);
      return redirect(res, '/admin/emails');
    }
    if (action === 'convert') {
      let parsed = {};
      try {
        parsed = JSON.parse(email.parsed || '{}');
      } catch {
        parsed = {};
      }
      const amount = Number(parsed.amount) || 0;
      const commissionRate = config.commission.supplierRate;
      const commission = Math.round(amount * (commissionRate / 100));
      const booking = db.createBooking({
        service_type: parsed.service || 'flight',
        source: 'gmail',
        collection_route: 'provider',
        partner: 'Harsh Rupani',
        customer_name: parsed.customer || 'Gmail import',
        phone: parsed.phone || '0000000000',
        email: parsed.email || 'import@riverandskytravels.in',
        travel_date: parsed.travelDate || isoDate(new Date()),
        pax: Number(parsed.pax) || 1,
        destination: parsed.route || parsed.destination || parsed.subject || 'Email import',
        supplier: parsed.airline || 'Provider',
        supplier_ref: parsed.pnr || '',
        pnr: parsed.pnr || '',
        total_amount: commission,
        base_amount: commission,
        commission_rate: commissionRate,
        commission_amount: commission,
        cost_amount: 0,
        status: 'confirmed',
        payment_status: 'unpaid',
        due_date: addDaysISO(new Date(), 30),
        notes: `Imported from Gmail. Customer amount ${money(amount)} paid directly to provider; R&S receivable is ${money(commission)} commission.`,
        meta: { emailImport: parsed, customerAmount: amount, providerPaid: true, account: email.account },
      });
      db.run("UPDATE emails SET status = 'converted', booking_id = ? WHERE id = ?", booking.id, id);
      return redirect(res, `/admin/bookings/${booking.id}`);
    }
  }

  return html(res, notFoundPage(), 404);
}

function serveStatic(pathname, res) {
  let relative = pathname === '/favicon.svg' ? 'favicon.svg' : pathname.replace(/^\//, '');
  if (pathname === '/robots.txt' || pathname === '/sitemap.xml') relative = pathname.slice(1);
  const file = path.join(config.publicDir, relative);
  const resolved = path.resolve(file);
  if (!resolved.startsWith(path.resolve(config.publicDir) + path.sep)) return send(res, 403, 'Forbidden');
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return send(res, 404, 'Not found');
  const ext = path.extname(resolved).toLowerCase();
  const cache = pathname.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache';
  send(res, 200, fs.readFileSync(resolved), {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': cache,
  });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error('[river-sky]', error);
    if (res.headersSent) return res.end();
    html(res, enquiryPage('Something went wrong', 'The desk has been notified. Please try again, or message us on WhatsApp.'), 500);
  });
});

server.listen(config.port, () => {
  console.log(`River & Sky Travels running at ${config.siteUrl}`);
  console.log(`Mode: ${!config.demo ? 'LIVE' : config.sampleMode ? 'PREVIEW (sample inventory, demo payments)' : 'PRODUCTION (online payments off)'}`);
  console.log(`Admin: ${config.siteUrl}/admin`);
  if (config.production && config.admin.password === 'change-me-now') {
    console.warn('[river-sky] WARNING: ADMIN_PASSWORD is still the default. Set it before going live.');
  }
  if (config.production && config.ingest.secret === 'change-this-ingest-secret') {
    console.warn('[river-sky] WARNING: INGEST_SECRET is still the default. Set it before connecting Gmail.');
  }
  if (config.production && config.admin.sessionSecret === require('node:crypto').createHash('sha256').update(`${config.root}:river-sky-default`).digest('hex')) {
    console.warn('[river-sky] WARNING: SESSION_SECRET is using the built-in default.');
  }
});
