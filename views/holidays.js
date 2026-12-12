'use strict';

const { layout, icon, sectionHead, packageCard, breadcrumbs, whatsappUrl, searchPanel } = require('../lib/ui');
const { money, fmtDate, nights } = require('../lib/util');
const { listPackages, getPackage, destinationForPackage } = require('../lib/holidays');
const { PACKAGES, DEST_BY_CODE } = require('../lib/catalog');

function holidaysPage({ packages, filters, search }) {
  const themes = ['all', 'Honeymoon', 'Family', 'Weekend'];
  const body = `
  <section class="page-head page-head--holidays">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Holidays' }])}
      <div class="holiday-hero">
        <div>
          <p class="eyebrow"><span></span>Holidays, planned properly</p>
          <h1>Trips with a <em>point of view.</em></h1>
          <p class="section-copy">Start from one of our itineraries or send us a blank page. Flights, stays, transfers and the good tables — one confirmation, one WhatsApp thread.</p>
          <div class="theme-tabs">
            ${themes.map((theme) => `<a class="filter-chip ${String(filters.theme || 'all') === theme ? 'is-active' : ''}" href="/holidays?${new URLSearchParams({ ...(filters.dest ? { dest: filters.dest } : {}), ...(theme !== 'all' ? { theme } : {}) })}">${theme === 'all' ? 'All trips' : theme}</a>`).join('')}
          </div>
        </div>
        <div class="holiday-hero-card">
          <span class="holiday-hero-badge">Custom trips, no template</span>
          <h3>Not seeing your trip?</h3>
          <p>Tell us the dates, the budget and who’s coming. We’ll build a day-by-day plan and price it honestly.</p>
          <a class="btn btn--primary btn--wide" href="/contact?service=Holiday">Start a custom plan ${icon('arrow')}</a>
          <a class="text-link" href="${whatsappUrl('Hi, I would like a custom holiday plan.')}" target="_blank" rel="noopener">${icon('whatsapp')} Or send a WhatsApp</a>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--tight">
    <div class="shell">
      <div class="package-grid package-grid--all">
        ${packages.map((pkg, index) => packageCard(pkg, index)).join('')}
      </div>
      ${packages.length === 0 ? `<p class="muted center">No packages match that filter yet — <a href="/contact">tell us what you have in mind</a>.</p>` : ''}
    </div>
  </section>

  <section class="section section--sand">
    <div class="shell">
      ${sectionHead({ eyebrow: 'What’s included', title: 'The boring parts, <em>handled.</em>', copy: 'Every River & Sky holiday includes the things that usually go wrong: transfers, check-in support and a number that answers.' })}
      <div class="included-grid">
        <div>${icon('plane')}<h3>Flights &amp; baggage</h3><p>Economy fares with baggage included, seat requests where the airline allows, and web check-in reminders.</p></div>
        <div>${icon('hotel')}<h3>Stays that fit</h3><p>Rooms chosen for the traveller — connecting rooms for families, quiet floors for honeymooners.</p></div>
        <div>${icon('pin')}<h3>Transfers</h3><p>Private airport transfers with a driver who knows the hotel gate, not just the city.</p></div>
        <div>${icon('whatsapp')}<h3>On-trip support</h3><p>One WhatsApp thread with the desk for delays, changes and “where do we eat?”.</p></div>
      </div>
    </div>
  </section>`;

  return layout({
    title: 'Holiday Packages',
    description: 'Curated holidays — honeymoons, family trips and long weekends — customised and priced by River & Sky Travels.',
    body,
    active: 'holidays',
    bodyClass: 'page-holidays',
  });
}

function holidayPage({ pkg, dest, packages }) {
  const itinerary = pkg.itinerary
    .map(
      (day) => `<div class="day-row"><span class="day-num">${String(day.day).padStart(2, '0')}</span><div><h3>${esc(day.title)}</h3><p>${esc(day.detail)}</p></div></div>`
    )
    .join('');
  const body = `
  <section class="holiday-detail-hero">
    <div class="holiday-detail-art"><img src="/assets/art/${pkg.code.toLowerCase()}.svg" alt="${esc(dest ? dest.city : pkg.title)}"></div>
    <div class="shell holiday-detail-inner">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { href: '/holidays', label: 'Holidays' }, { label: pkg.title }])}
      <div class="holiday-detail-copy">
        <p class="eyebrow eyebrow--light"><span></span>${esc(pkg.theme)} · ${pkg.nights} nights / ${pkg.days} days</p>
        <h1>${esc(pkg.title)}</h1>
        <p>${esc(pkg.summary)}</p>
        <div class="holiday-facts">
          <span>${icon('pin')} ${esc(dest ? dest.city : pkg.code)}</span>
          <span>${icon('calendar')} ${pkg.nights} nights</span>
          <span>${icon('users')} Private departure</span>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="shell holiday-layout">
      <div class="holiday-main">
        <div class="holiday-block">
          <h2>Trip highlights</h2>
          <ul class="highlight-list">${pkg.highlights.map((item) => `<li>${icon('check')} ${esc(item)}</li>`).join('')}</ul>
        </div>
        <div class="holiday-block">
          <h2>Day by day</h2>
          <div class="itinerary">${itinerary}</div>
        </div>
        <div class="holiday-two-col">
          <div class="holiday-block"><h2>Included</h2><ul class="inclusion-list">${pkg.inclusions.map((x) => `<li>${icon('check')} ${esc(x)}</li>`).join('')}</ul></div>
          <div class="holiday-block"><h2>Not included</h2><ul class="inclusion-list inclusion-list--muted">${pkg.exclusions.map((x) => `<li>${icon('close')} ${esc(x)}</li>`).join('')}</ul></div>
        </div>
        <div class="holiday-block holiday-note">
          <p><strong>Prices are per person on twin sharing.</strong> Solo, single-supplement and child rates are quoted on request. International packages exclude visa fees unless listed.</p>
        </div>
      </div>

      <aside class="holiday-aside">
        <div class="book-card">
          <p class="book-kicker">From</p>
          <p class="book-price">${money(pkg.price)} <span>/ person</span></p>
          <p class="book-note">Twin sharing · taxes included · customisable</p>
          <form method="post" action="/select">
            <input type="hidden" name="type" value="holiday">
            <input type="hidden" name="slug" value="${esc(pkg.slug)}">
            <label class="field"><span>Travellers</span><select name="pax">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n} traveller${n > 1 ? 's' : ''}</option>`).join('')}</select></label>
            <button class="btn btn--primary btn--wide" type="submit">Reserve this trip ${icon('arrow')}</button>
            <p class="book-fine">Pay securely online to confirm. For custom dates or groups, the desk will call to lock hotels and dates before any charge.</p>
          </form>
          <div class="book-divider"><span>or</span></div>
          <a class="btn btn--whatsapp btn--wide" href="${whatsappUrl(`Hi, I'd like to customise the ${pkg.title} package.`)}" target="_blank" rel="noopener">${icon('whatsapp')} Customise on WhatsApp</a>
          <div class="book-assurance"><span>${icon('shield')} Secure payment</span><span>${icon('refund')} Clear cancellation policy</span></div>
        </div>
      </aside>
    </div>
  </section>

  <section class="section section--sand">
    <div class="shell">
      ${sectionHead({ eyebrow: 'You might also like', title: 'Other trips, <em>same desk.</em>' })}
      <div class="package-grid">${packages.filter((p) => p.slug !== pkg.slug).slice(0, 3).map((p, i) => packageCard(p, i)).join('')}</div>
    </div>
  </section>`;

  return layout({
    title: pkg.title,
    description: pkg.summary,
    body,
    active: 'holidays',
    bodyClass: 'page-holiday-detail',
  });
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

module.exports = { holidaysPage, holidayPage };
