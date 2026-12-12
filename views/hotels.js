'use strict';

const { layout, icon, searchPanel, hotelCard, breadcrumbs, emptyState, whatsappUrl, destinationCard } = require('../lib/ui');
const { fmtDate, money, nights } = require('../lib/util');
const { DESTINATIONS } = require('../lib/catalog');

function qs(params) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    sp.set(key, value);
  }
  return sp.toString();
}

function hotelsPage({ search, hotels, meta, filters }) {
  const baseParams = {
    dest: search.dest,
    checkIn: search.checkIn,
    checkOut: search.checkOut,
    rooms: search.rooms,
    guests: search.guests,
  };
  const link = (extra) => `/hotels?${qs({ ...baseParams, ...filters, ...extra })}`;
  const starFilter = (value, label) => `<a class="filter-chip ${String(filters.stars || '') === String(value) ? 'is-active' : ''}" href="${link({ stars: value })}">${label}</a>`;

  const body = `
  <section class="page-head">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Hotels' }])}
      <div class="results-title">
        <div>
          <p class="eyebrow"><span></span>Hand-picked stays</p>
          <h1>${meta.destination ? `Stay in <em>${meta.destination}</em>` : 'Find your next <em>stay</em>'}</h1>
          <p class="results-sub">${meta.checkIn ? `${fmtDate(meta.checkIn)} – ${fmtDate(meta.checkOut)} · ${meta.nights} night${meta.nights > 1 ? 's' : ''} · ${meta.rooms} room${meta.rooms > 1 ? 's' : ''} · ${meta.guests} guest${meta.guests > 1 ? 's' : ''}` : 'Search by destination, dates and guests.'}</p>
        </div>
        <details class="modify-search">
          <summary class="btn btn--outline btn--small">${icon('calendar')} Modify search</summary>
          <div class="modify-panel">${searchPanel('hotels', search)}</div>
        </details>
      </div>
    </div>
  </section>

  <section class="results-section">
    <div class="shell results-layout">
      <aside class="filters">
        <div class="filter-block">
          <h3>Star rating</h3>
          <div class="filter-chips">${starFilter('', 'Any')}${starFilter('5', '5 star')}${starFilter('4', '4 star')}${starFilter('3', '3 star')}</div>
        </div>
        <div class="filter-block">
          <h3>Price per night</h3>
          <div class="filter-chips filter-chips--stack">
            <a class="filter-chip ${!filters.maxPrice ? 'is-active' : ''}" href="${link({ maxPrice: '' })}">Any budget</a>
            <a class="filter-chip ${filters.maxPrice === '8000' ? 'is-active' : ''}" href="${link({ maxPrice: '8000' })}">Under ${money(8000)}</a>
            <a class="filter-chip ${filters.maxPrice === '15000' ? 'is-active' : ''}" href="${link({ maxPrice: '15000' })}">Under ${money(15000)}</a>
            <a class="filter-chip ${filters.maxPrice === '25000' ? 'is-active' : ''}" href="${link({ maxPrice: '25000' })}">Under ${money(25000)}</a>
          </div>
        </div>
        <div class="filter-block filter-block--note">
          <h3>Why book here</h3>
          <p>Room rates include taxes. We reconfirm the room with the hotel after payment and send a voucher with the front-desk details.</p>
        </div>
        <a class="btn btn--whatsapp btn--small btn--wide" href="${whatsappUrl(`Hi, I need help choosing a hotel${meta.destination ? ` in ${meta.destination}` : ''}.`)}" target="_blank" rel="noopener">${icon('whatsapp')} Ask for a recommendation</a>
      </aside>

      <div class="results-main">
        <div class="results-toolbar">
          <p><strong>${hotels.length}</strong> stay${hotels.length === 1 ? '' : 's'}${meta.destination ? ` in ${meta.destination}` : ''}</p>
          <span class="results-tag">${icon('check')} Taxes included</span>
        </div>

        ${hotels.length === 0
          ? `<div class="empty-wrap">${emptyState({
              title: 'No stays for that search',
              copy: 'Try another destination or widen the dates — or ask the desk for a hand-picked option.',
              action: 'Talk to the desk',
              href: whatsappUrl('Hi, I need help finding a hotel.'),
            })}${DESTINATIONS.length ? `<div class="dest-mini-grid">${DESTINATIONS.slice(0, 4).map((d, i) => destinationCard(d, i)).join('')}</div>` : ''}</div>`
          : `<div class="hotel-list">${hotels.map((hotel) => hotelCard(hotel, search)).join('')}</div>`}

        <div class="results-foot">
          <p>Hotel inventory is illustrative in preview mode. Rates are per room per night and include applicable taxes.</p>
        </div>
      </div>
    </div>
  </section>`;

  return layout({
    title: meta.destination ? `Hotels in ${meta.destination}` : 'Hotels',
    description: `Hand-picked hotels and resorts${meta.destination ? ` in ${meta.destination}` : ''} with breakfast, transfers and flexible cancellation.`,
    body,
    active: 'hotels',
    bodyClass: 'page-hotels',
  });
}

module.exports = { hotelsPage, qs };
