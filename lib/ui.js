'use strict';

const config = require('../config');
const {
  esc, money, fmtDate, fmtTime, duration, initials, isoDate, addDaysISO,
} = require('./util');
const { AIRPORTS, DESTINATIONS, DEST_BY_CODE, AIRLINES } = require('./catalog');

const NAV = [
  { href: '/flights', label: 'Flights', key: 'flights' },
  { href: '/hotels', label: 'Hotels', key: 'hotels' },
  { href: '/holidays', label: 'Holidays', key: 'holidays' },
  { href: '/destinations', label: 'Destinations', key: 'destinations' },
  { href: '/about', label: 'About', key: 'about' },
  { href: '/contact', label: 'Contact', key: 'contact' },
];

const ICONS = {
  plane: '<path d="M10.2 13.8 3 12.4V10l7.2 1.4L14 5h2.6l-2.2 7.1 4.6 1.8V16l-4.6-.9L12 22h-2.2l.4-8.2Z"/>',
  hotel: '<path d="M3 21h18M5 21V5a1 1 0 0 1 1-1h7v17M13 9h5a1 1 0 0 1 1 1v11M8 8h2M8 12h2M8 16h2"/>',
  palm: '<path d="M12 21V10M12 10c-1.5-3-4.5-4.5-7-3.5 2.8-.4 4.8.7 6 2M12 10c1.5-3 4.5-4.5 7-3.5-2.8-.4-4.8.7-6 2M12 10c.4-3.4-1.5-6-4.3-6.6 2 .9 3.2 2.7 3.8 4.9M12 10c-.4-3.4 1.5-6 4.3-6.6-2 .9-3.2 2.7-3.8 4.9"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M9 7h8v8"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
  whatsapp: '<path d="M20 11.6a8 8 0 0 1-11.9 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z"/><path d="M9.2 8.4c.3 2.6 2 4.4 4.6 5.2"/>',
  phone: '<path d="M6 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L16 12.5 20 14v3a2 2 0 0 1-2 2A15 15 0 0 1 4 5a2 2 0 0 1 2-2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  check: '<path d="m5 13 4 4L19 7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6h-2"/><rect x="6" y="14" width="12" height="7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  spark: '<path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  refund: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
};

function icon(name, extra = '') {
  const body = ICONS[name] || '';
  return `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function logoMark(extra = '') {
  return `<svg class="logo-mark ${extra}" viewBox="0 0 48 48" role="img" aria-label="River & Sky Travels">
    <rect width="48" height="48" rx="14" fill="#063B4A"/>
    <circle cx="34" cy="14" r="6" fill="#F3C98B"/>
    <path d="M2 31c6 0 6 4 12 4s6-4 12-4 6 4 12 4 6-4 8-4v10H2V31Z" fill="#1E7F96"/>
    <path d="M4 36c5 0 5 3 10 3s5-3 10-3 5 3 10 3 5-3 10-3" fill="none" stroke="#7AD3C6" stroke-width="2" stroke-linecap="round"/>
    <path d="M9 24c4-5 9-7 15-7-4 2-6 4-7 7 3-1 6 0 8 2-4-1-8 0-11 2-3 2-5 5-5 5V24Z" fill="#F7F1E7"/>
  </svg>`;
}

function header(active, { over = false } = {}) {
  const links = NAV.map(
    (item) => `<a href="${item.href}" class="${item.key === active ? 'is-active' : ''}">${item.label}</a>`
  ).join('');
  return `<header class="site-header ${over ? 'site-header--over' : ''}" data-header>
  <div class="shell header-inner">
    <a class="brand" href="/" aria-label="${esc(config.brand.name)} home">
      ${logoMark()}
      <span class="brand-text"><strong>River <em>&amp;</em> Sky</strong><span>Travels · Flights · Hotels · Holidays</span></span>
    </a>
    <nav class="site-nav" id="site-nav" aria-label="Primary">${links}</nav>
    <div class="header-actions">
      <a class="header-link" href="/manage">Manage booking</a>
      <a class="btn btn--ghost btn--small header-wa" href="${whatsappUrl()}" target="_blank" rel="noopener">${icon('whatsapp')} <span>WhatsApp</span></a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" data-menu>${icon('menu')}<span class="sr-only">Menu</span></button>
    </div>
  </div>
</header>`;
}

function footer() {
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="shell footer-grid">
    <div class="footer-brand">
      <a class="brand brand--footer" href="/">${logoMark()}<span class="brand-text"><strong>River <em>&amp;</em> Sky</strong><span>Travels</span></span></a>
      <p>Flights, hotels and holidays — domestic and international — planned around you, with a real person on the other end.</p>
      <p class="footer-note">${esc(config.brand.legalName)} · ${esc(config.brand.city)}, India</p>
    </div>
    <div>
      <h4>Explore</h4>
      <a href="/flights">Flights</a>
      <a href="/hotels">Hotels</a>
      <a href="/holidays">Holiday packages</a>
      <a href="/destinations">Destinations</a>
      <a href="/manage">Manage booking</a>
    </div>
    <div>
      <h4>Company</h4>
      <a href="/about">About us</a>
      <a href="/services">Services</a>
      <a href="/contact">Contact</a>
      <a href="/terms">Terms &amp; conditions</a>
      <a href="/privacy">Privacy policy</a>
      <a href="/refund-policy">Cancellation &amp; refunds</a>
    </div>
    <div>
      <h4>Talk to us</h4>
      <a href="tel:${esc(config.brand.phone.replace(/\s/g, ''))}">${esc(config.brand.phone)}</a>
      <a href="mailto:${esc(config.brand.email)}">${esc(config.brand.email)}</a>
      <a href="${whatsappUrl()}" target="_blank" rel="noopener">WhatsApp · 24/7</a>
      <p class="footer-note">Mon–Sun · 9:00–21:00 IST<br>Emergency support on WhatsApp</p>
    </div>
  </div>
  <div class="shell footer-bottom">
    <p>© ${year} ${esc(config.brand.name)}. All rights reserved.</p>
    <p class="footer-pay">${config.payments.enabled ? `${icon('lock')} Secure payments via ${config.payments.label} · Visa · Mastercard · RuPay · UPI` : 'Availability and price confirmed by our desk before you pay'}</p>
  </div>
</footer>`;
}

function whatsappUrl(text = 'Hi River & Sky Travels, I need help with a booking.') {
  return `https://wa.me/${config.brand.whatsapp}?text=${encodeURIComponent(text)}`;
}

function layout({ title, description, body, active = '', over = false, bodyClass = '', scripts = '', noFooter = false }) {
  const pageTitle = title ? `${title} · ${config.brand.name}` : `${config.brand.name} — Flights, Hotels & Holidays`;
  const metaDesc = description || 'Flights, hotels and custom holidays, planned by a real travel desk. Lowest price guaranteed.';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(metaDesc)}">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(metaDesc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(config.brand.name)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..600&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css?v=7">
${config.demo ? '' : ''}
</head>
<body class="${bodyClass}">
<a class="skip-link" href="#main">Skip to content</a>
${config.sampleMode ? `<div class="preview-bar" data-preview-bar><span><strong>Preview mode</strong> — sample fares and rooms. Add Cashfree/Razorpay + supplier keys to go live.</span><button type="button" aria-label="Dismiss" data-preview-close>${icon('close')}</button></div>` : ''}
${header(active, { over })}
<main id="main">${body}</main>
${noFooter ? '' : footer()}
<a class="wa-float" href="${whatsappUrl()}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${icon('whatsapp')}</a>
<script src="/assets/app.js?v=7" defer></script>
${scripts}
</body>
</html>`;
}

function sectionHead({ eyebrow, title, copy, align = '' }) {
  return `<div class="section-head ${align ? `section-head--${align}` : ''}">
    ${eyebrow ? `<p class="eyebrow"><span></span>${esc(eyebrow)}</p>` : ''}
    <h2>${title}</h2>
    ${copy ? `<p class="section-copy">${copy}</p>` : ''}
  </div>`;
}

function airportOptions(selected, { domesticOnly = false } = {}) {
  const groups = { India: [], International: [] };
  for (const airport of AIRPORTS) {
    if (domesticOnly && airport.country !== 'India') continue;
    const group = airport.country === 'India' ? 'India' : 'International';
    groups[group].push(
      `<option value="${airport.code}" ${airport.code === selected ? 'selected' : ''}>${esc(airport.city)} (${airport.code})</option>`
    );
  }
  return Object.entries(groups)
    .filter(([, items]) => items.length)
    .map(([label, items]) => `<optgroup label="${label}">${items.join('')}</optgroup>`)
    .join('');
}

function destinationOptions(selected) {
  return DESTINATIONS.map(
    (dest) => `<option value="${dest.code}" ${dest.code === selected ? 'selected' : ''}>${esc(dest.city)} · ${esc(dest.country)}</option>`
  ).join('');
}

function paxSelect(name, value, max = 9, label = '') {
  let options = '';
  for (let i = 0; i <= max; i += 1) {
    options += `<option value="${i}" ${Number(value) === i ? 'selected' : ''}>${i}${label ? ` ${label}` : ''}</option>`;
  }
  return options;
}

function searchPanel(active = 'flights', values = {}) {
  const today = isoDate(new Date());
  const depart = values.date || addDaysISO(today, 21);
  const ret = values.returnDate || '';
  const checkIn = values.checkIn || addDaysISO(today, 14);
  const checkOut = values.checkOut || addDaysISO(today, 17);
  const from = values.from || 'BOM';
  const to = values.to || 'DXB';
  const adults = values.adults || 2;
  const children = values.children || 0;
  const infants = values.infants || 0;
  const cabin = values.cabin || 'economy';
  const rooms = values.rooms || 1;
  const guests = values.guests || 2;
  const dest = values.dest || 'DXB';
  const tab = (key, label, iconName) =>
    `<label class="search-tab ${active === key ? 'is-active' : ''}">
      <input type="radio" name="search-tab" value="${key}" ${active === key ? 'checked' : ''} data-tab>
      ${icon(iconName)}<span>${label}</span>
    </label>`;

  return `<div class="search-panel" id="search">
    <div class="search-tabs" role="tablist" aria-label="Search type">
      ${tab('flights', 'Flights', 'plane')}
      ${tab('hotels', 'Hotels', 'hotel')}
      ${tab('holidays', 'Holidays', 'palm')}
    </div>
    <div class="search-forms">
      <form class="search-form ${active === 'flights' ? 'is-active' : ''}" data-panel="flights" method="get" action="/flights">
        <div class="sf-grid">
          <label class="field span3"><span>From</span><select name="from" required>${airportOptions(from)}</select></label>
          <label class="field span3"><span>To</span><select name="to" required>${airportOptions(to)}</select></label>
          <label class="field span2"><span>Depart</span><input type="date" name="date" value="${depart}" min="${today}" required></label>
          <label class="field span2"><span>Return <em>optional</em></span><input type="date" name="returnDate" value="${ret}" min="${depart}"></label>
          <div class="span2 sf-submit"><button class="btn btn--primary btn--wide" type="submit">${icon('plane')} Search flights</button></div>
          <div class="sf-options span12">
            <div class="pax-group" role="group" aria-label="Travellers">
              <label><span>Adults</span><select name="adults">${paxSelect('adults', adults, 9)}</select></label>
              <label><span>Children</span><select name="children">${paxSelect('children', children, 6)}</select></label>
              <label><span>Infants</span><select name="infants">${paxSelect('infants', infants, 4)}</select></label>
            </div>
            <label class="field field--inline"><span>Cabin</span><select name="cabin">
              <option value="economy" ${cabin === 'economy' ? 'selected' : ''}>Economy</option>
              <option value="premium" ${cabin === 'premium' ? 'selected' : ''}>Premium economy</option>
              <option value="business" ${cabin === 'business' ? 'selected' : ''}>Business</option>
            </select></label>
            <p class="sf-hint">Leave return empty for a one-way trip.</p>
          </div>
        </div>
      </form>

      <form class="search-form ${active === 'hotels' ? 'is-active' : ''}" data-panel="hotels" method="get" action="/hotels">
        <div class="sf-grid">
          <label class="field span4"><span>Destination</span><select name="dest" required>${destinationOptions(dest)}</select></label>
          <label class="field span2"><span>Check-in</span><input type="date" name="checkIn" value="${checkIn}" min="${today}" required></label>
          <label class="field span2"><span>Check-out</span><input type="date" name="checkOut" value="${checkOut}" min="${checkIn}" required></label>
          <label class="field span1"><span>Rooms</span><select name="rooms">${paxSelect('rooms', rooms, 5)}</select></label>
          <label class="field span1"><span>Guests</span><select name="guests">${paxSelect('guests', guests, 9)}</select></label>
          <div class="span2 sf-submit"><button class="btn btn--primary btn--wide" type="submit">${icon('hotel')} Search stays</button></div>
        </div>
      </form>

      <form class="search-form ${active === 'holidays' ? 'is-active' : ''}" data-panel="holidays" method="get" action="/holidays">
        <div class="sf-grid">
          <label class="field span4"><span>Destination</span><select name="dest"><option value="">Anywhere</option>${destinationOptions(dest)}</select></label>
          <label class="field span3"><span>Travel month</span><input type="month" name="month" value="${values.month || ''}"></label>
          <label class="field span2"><span>Travellers</span><select name="pax">${paxSelect('pax', values.pax || 2, 9)}</select></label>
          <label class="field span3"><span>Theme</span><select name="theme">
            <option value="all">Any theme</option>
            <option value="Honeymoon" ${values.theme === 'Honeymoon' ? 'selected' : ''}>Honeymoon</option>
            <option value="Family" ${values.theme === 'Family' ? 'selected' : ''}>Family</option>
            <option value="Weekend" ${values.theme === 'Weekend' ? 'selected' : ''}>Weekend</option>
          </select></label>
          <div class="span12 sf-submit sf-submit--row"><button class="btn btn--primary" type="submit">${icon('palm')} Find holidays</button></div>
        </div>
      </form>
    </div>
  </div>`;
}

function destinationCard(dest, index = 0) {
  return `<a class="dest-card" href="/destinations#${dest.code.toLowerCase()}" style="--dest-a:${dest.palette[1]};--dest-b:${dest.palette[0]}">
    <img src="/assets/art/${dest.code.toLowerCase()}.svg" alt="${esc(dest.city)} illustration" loading="lazy">
    <div class="dest-card-body">
      <span class="dest-code">${dest.code}</span>
      <h3>${esc(dest.city)}</h3>
      <p>${esc(dest.kicker)}</p>
      <span class="dest-price">${config.sampleMode ? `from ${esc(dest.flightFrom)}` : 'Ask for fares'} <span class="arrow">${icon('arrowUpRight')}</span></span>
    </div>
  </a>`;
}

function packageCard(pkg, index = 0) {
  const dest = DEST_BY_CODE[pkg.code];
  return `<a class="package-card" href="/holidays/${pkg.slug}">
    <div class="package-media"><img src="/assets/art/${pkg.code.toLowerCase()}.svg" alt="${esc(dest ? dest.city : pkg.title)}" loading="lazy"><span class="package-badge">${esc(pkg.theme)}</span><span class="package-nights">${pkg.nights} nights</span></div>
    <div class="package-body">
      <p class="package-kicker">${esc(dest ? dest.city : '')} · ${pkg.days} days</p>
      <h3>${esc(pkg.title)}</h3>
      <p class="package-sub">${esc(pkg.subtitle)}</p>
      <div class="package-foot"><span>from <strong>${money(pkg.price)}</strong> <small>/ person</small></span><span class="arrow">${icon('arrowUpRight')}</span></div>
    </div>
  </a>`;
}

function hotelCard(hotel, query = {}) {
  const stars = '★'.repeat(hotel.stars);
  const rooms = hotel.roomOptions
    .map(
      (room, index) => `<form class="room-row" method="post" action="/select">
        <input type="hidden" name="type" value="hotel">
        <input type="hidden" name="dest" value="${hotel.destinationCode}">
        <input type="hidden" name="hotelId" value="${hotel.id}">
        <input type="hidden" name="roomIndex" value="${index}">
        <input type="hidden" name="checkIn" value="${hotel.checkIn}">
        <input type="hidden" name="checkOut" value="${hotel.checkOut}">
        <input type="hidden" name="rooms" value="${hotel.rooms}">
        <input type="hidden" name="guests" value="${hotel.guests}">
        <div class="room-info"><strong>${esc(room.name)}</strong><span>${room.extra ? `+${money(room.extra)}/night` : 'Best available rate'}</span></div>
        <div class="room-price"><strong>${money(room.total)}</strong><span>${hotel.nights} nights · ${hotel.rooms} room${hotel.rooms > 1 ? 's' : ''} · incl. taxes</span></div>
        <button class="btn btn--small btn--primary" type="submit">Select</button>
      </form>`
    )
    .join('');
  return `<article class="hotel-card">
    <div class="hotel-media"><img src="/assets/art/${hotel.destinationCode.toLowerCase()}.svg" alt="${esc(hotel.destination)}" loading="lazy"><span class="hotel-stars">${stars}</span></div>
    <div class="hotel-body">
      <div class="hotel-head">
        <div><p class="hotel-area">${esc(hotel.area)} · ${esc(hotel.destination)}</p><h3>${esc(hotel.name)}</h3></div>
        <span class="rating"><strong>${hotel.rating}</strong><span>${esc(hotel.ratingLabel)}<br>${hotel.reviews.toLocaleString('en-IN')} reviews</span></span>
      </div>
      <ul class="amenities">${hotel.amenities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
      <p class="cancel-note">${esc(hotel.cancellation)}</p>
      <div class="room-list">${rooms}</div>
    </div>
  </article>`;
}

function flightCard(offer, search) {
  const hidden = `
    <input type="hidden" name="type" value="flight">
    <input type="hidden" name="from" value="${search.from}">
    <input type="hidden" name="to" value="${search.to}">
    <input type="hidden" name="date" value="${search.date}">
    <input type="hidden" name="returnDate" value="${search.returnDate || ''}">
    <input type="hidden" name="cabin" value="${offer.cabin}">
    <input type="hidden" name="offerId" value="${esc(offer.id)}">
    <input type="hidden" name="adults" value="${search.adults}">
    <input type="hidden" name="children" value="${search.children}">
    <input type="hidden" name="infants" value="${search.infants}">`;
  const fares = offer.fares
    .map(
      (fare) => `<form class="fare-option" method="post" action="/select">
        ${hidden}
        <input type="hidden" name="fare" value="${fare.code}">
        <div class="fare-copy"><strong>${esc(fare.name)}</strong><span>${esc(fare.baggage)}${fare.refundable ? ' · refundable' : ' · non-refundable'}</span></div>
        <strong class="fare-price">${money(fare.price)}</strong>
        <button class="btn btn--small ${fare.code === 'SAVER' ? 'btn--primary' : 'btn--outline'}" type="submit">Select</button>
      </form>`
    )
    .join('');
  const returnLeg = offer.tripType === 'round' && offer.returnFlight
    ? `<div class="return-leg"><span class="leg-label">Return</span><strong>${esc(offer.returnFlight.airline)} ${esc(offer.returnFlight.flightNo)}</strong><span>${fmtDate(offer.returnFlight.depart, { short: true })} · ${offer.returnFlight.departTime} → ${offer.returnFlight.arriveTime}</span><span>${offer.returnFlight.duration} · ${offer.returnFlight.stops ? '1 stop' : 'Non-stop'}</span></div>`
    : '';
  return `<article class="flight-card">
    <div class="flight-main">
      <div class="flight-airline">
        <span class="airline-badge" style="--air:${esc((AIRLINES[offer.code] || {}).color || '#063B4A')}">${esc(offer.code)}</span>
        <div><strong>${esc(offer.airline)}</strong><span>${esc(offer.flightNo)} · ${esc(offer.aircraft)}</span></div>
      </div>
      <div class="flight-route">
        <div class="endpoint"><strong>${offer.departTime}</strong><span>${offer.from}</span></div>
        <div class="route-line"><span>${offer.duration}</span><i></i><em>${offer.stops ? '1 stop' : 'Non-stop'}</em></div>
        <div class="endpoint endpoint--right"><strong>${offer.arriveTime}${offer.arriveDayOffset ? '<sup>+1</sup>' : ''}</strong><span>${offer.to}</span></div>
      </div>
      <div class="flight-price">
        <span class="from-label">from</span>
        <strong>${money(offer.price)}</strong>
        <span class="per">per traveller</span>
        <span class="seats">${offer.seatsLeft} seats left</span>
      </div>
    </div>
    ${returnLeg}
    <div class="flight-meta">
      <span>${icon('clock')} ${offer.onTime}% on time</span>
      <span>${icon('shield')} ${offer.fareName} fare</span>
      <span class="flight-total">Total for ${search.pax} traveller${search.pax > 1 ? 's' : ''}: <strong>${money(offer.price * search.pax + 199)}</strong></span>
    </div>
    <details class="fare-drawer">
      <summary>View fares &amp; select ${icon('chevron')}</summary>
      <div class="fare-list">${fares}</div>
    </details>
  </article>`;
}

function statusPill(status) {
  const map = {
    confirmed: ['Confirmed', 'ok'],
    pending_payment: ['Payment pending', 'warn'],
    part_paid: ['Part paid', 'warn'],
    cancelled: ['Cancelled', 'bad'],
    completed: ['Completed', 'muted'],
    paid: ['Paid', 'ok'],
    unpaid: ['Unpaid', 'warn'],
    partial: ['Part paid', 'warn'],
    verification_pending: ['Verifying', 'warn'],
    failed: ['Failed', 'bad'],
    refunded: ['Refunded', 'muted'],
    needs_review: ['Needs review', 'warn'],
    new: ['New', 'warn'],
    contacted: ['Contacted', 'muted'],
  };
  const [label, tone] = map[status] || [status, 'muted'];
  return `<span class="pill pill--${tone}">${esc(label)}</span>`;
}

function breadcrumbs(items) {
  return `<nav class="crumbs" aria-label="Breadcrumb">${items
    .map((item, index) => (index === items.length - 1 ? `<span>${esc(item.label)}</span>` : `<a href="${item.href}">${esc(item.label)}</a><i>/</i>`))
    .join('')}</nav>`;
}

function emptyState({ title, copy, action, href }) {
  return `<div class="empty-state"><div class="empty-icon">${icon('plane')}</div><h3>${esc(title)}</h3><p>${esc(copy)}</p>${action ? `<a class="btn btn--primary" href="${href}">${esc(action)}</a>` : ''}</div>`;
}

module.exports = {
  layout,
  header,
  footer,
  icon,
  logoMark,
  sectionHead,
  searchPanel,
  airportOptions,
  destinationOptions,
  destinationCard,
  packageCard,
  hotelCard,
  flightCard,
  statusPill,
  breadcrumbs,
  emptyState,
  whatsappUrl,
  NAV,
};
