'use strict';

const { layout, icon, searchPanel, flightCard, breadcrumbs, emptyState, whatsappUrl } = require('../lib/ui');
const { money, fmtDate } = require('../lib/util');
const { AIRLINES } = require('../lib/catalog');

function qs(params) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    sp.set(key, value);
  }
  return sp.toString();
}

function flightsPage({ search, offers, filters, meta, airlines }) {
  const pax = Number(search.adults) + Number(search.children) + Number(search.infants);
  const baseParams = {
    from: search.from,
    to: search.to,
    date: search.date,
    returnDate: search.returnDate || '',
    adults: search.adults,
    children: search.children,
    infants: search.infants,
    cabin: search.cabin,
  };
  const link = (extra) => `/flights?${qs({ ...baseParams, ...filters, ...extra })}`;
  const activeStops = filters.stops || '';
  const activeWindow = filters.window || '';
  const sort = filters.sort || 'price';
  const airlineSet = new Set(String(filters.airline || '').split(',').filter(Boolean));
  const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : '';
  const searchWithPax = { ...search, pax };

  const sortTab = (key, label) => `<a class="sort-tab ${sort === key ? 'is-active' : ''}" href="${link({ sort: key })}">${label}</a>`;
  const stopLink = (value, label) => `<a class="filter-chip ${activeStops === value ? 'is-active' : ''}" href="${link({ stops: value })}">${label}</a>`;
  const windowLink = (value, label, sub) => `<a class="filter-row ${activeWindow === value ? 'is-active' : ''}" href="${link({ window: value })}"><span>${label}</span><small>${sub}</small></a>`;

  const airlineForm = `<form class="airline-filter" method="get" action="/flights">
    ${Object.entries(baseParams).map(([k, v]) => `<input type="hidden" name="${k}" value="${String(v)}">`).join('')}
    <input type="hidden" name="sort" value="${sort}">
    ${activeStops ? `<input type="hidden" name="stops" value="${activeStops}">` : ''}
    ${activeWindow ? `<input type="hidden" name="window" value="${activeWindow}">` : ''}
    ${airlines.map((airline) => `<label class="check-row"><input type="checkbox" name="airline" value="${airline.code}" ${airlineSet.has(airline.code) ? 'checked' : ''}><span>${airline.name}</span><small>${money(airline.cheapest)}</small></label>`).join('')}
    <div class="filter-actions"><button class="btn btn--small btn--outline" type="submit">Apply airlines</button><a class="filter-reset" href="${link({ airline: '', stops: '', window: '', maxPrice: '', sort: 'price' })}">Reset</a></div>
  </form>`;

  const priceBuckets = (() => {
    const cheapest = meta.cheapest || 0;
    const buckets = [
      { label: `Under ${money(Math.max(5000, Math.round((cheapest + 5000) / 1000) * 1000))}`, value: Math.round((cheapest + 5000) / 1000) * 1000 },
      { label: `Under ${money(Math.round((cheapest + 15000) / 1000) * 1000)}`, value: Math.round((cheapest + 15000) / 1000) * 1000 },
      { label: 'Any price', value: '' },
    ];
    return buckets;
  })();

  const resultCount = offers.length;
  const body = `
  <section class="page-head page-head--compact">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Flights' }])}
      <div class="results-title">
        <div>
          <p class="eyebrow"><span></span>${esc(meta.fromCity)} → ${esc(meta.toCity)}</p>
          <h1>${esc(meta.fromCity)} <span class="title-arrow">${icon('arrow')}</span> ${esc(meta.toCity)}</h1>
          <p class="results-sub">${fmtDate(search.date, {})}${search.returnDate ? ` – ${fmtDate(search.returnDate, {})}` : ' · one way'} · ${pax} traveller${pax > 1 ? 's' : ''} · ${search.cabin === 'business' ? 'Business' : search.cabin === 'premium' ? 'Premium economy' : 'Economy'}</p>
        </div>
        <details class="modify-search">
          <summary class="btn btn--outline btn--small">${icon('calendar')} Modify search</summary>
          <div class="modify-panel">${searchPanel('flights', { ...search, to: search.to, from: search.from })}</div>
        </details>
      </div>
    </div>
  </section>

  <section class="results-section">
    <div class="shell results-layout">
      <aside class="filters">
        <div class="filter-block">
          <h3>Stops</h3>
          <div class="filter-chips">${stopLink('', 'Any')}${stopLink('0', 'Non-stop')}${stopLink('1', 'Up to 1 stop')}</div>
        </div>
        <div class="filter-block">
          <h3>Departure time</h3>
          ${windowLink('early', 'Early morning', '12am – 6am')}
          ${windowLink('morning', 'Morning', '6am – 12pm')}
          ${windowLink('afternoon', 'Afternoon', '12pm – 6pm')}
          ${windowLink('evening', 'Evening', '6pm – 12am')}
        </div>
        <div class="filter-block">
          <h3>Airlines</h3>
          ${airlineForm}
        </div>
        <div class="filter-block">
          <h3>Price per traveller</h3>
          <div class="filter-chips filter-chips--stack">
            ${priceBuckets.map((b) => `<a class="filter-chip ${String(maxPrice) === String(b.value) ? 'is-active' : ''}" href="${link({ maxPrice: b.value })}">${b.label}</a>`).join('')}
          </div>
        </div>
      </aside>

      <div class="results-main">
        <div class="results-toolbar">
          <p><strong>${resultCount}</strong> flight${resultCount === 1 ? '' : 's'} found</p>
          <div class="sort-tabs">${sortTab('price', 'Cheapest')}${sortTab('duration', 'Fastest')}${sortTab('depart', 'Earliest')}</div>
        </div>
        <div class="result-notes">
          <p>${icon('check')} Total price shown includes taxes and our ₹199 booking fee.</p>
          <p>${icon('shield')} Fares held for 40 minutes while you complete payment.</p>
        </div>

        <div class="assisted-banner">
          <div><strong>Need a specific MakeMyTrip or consolidator fare?</strong><span>We can book it for you through our partner desk and send a payment link.</span></div>
          <a class="btn btn--small btn--outline" href="/assisted?service=Flight&route=${encodeURIComponent(`${search.from}-${search.to}`)}">Request assisted booking ${icon('arrow')}</a>
        </div>

        ${resultCount === 0
          ? emptyState({
              title: 'No flights on this route yet',
              copy: 'Our online inventory is still growing. Send us the route and dates — the desk can almost always find a fare.',
              action: 'Request an assisted booking',
              href: '/assisted?service=Flight',
            })
          : `<div class="flight-list">${offers.map((offer) => flightCard(offer, searchWithPax)).join('')}</div>`}

        <div class="results-foot">
          <p>Fares are per traveller and change with availability. In preview mode, inventory is illustrative — connect a supplier before selling.</p>
          <a href="${whatsappUrl('Hi, I need help choosing a flight.')}" target="_blank" rel="noopener" class="text-link">${icon('whatsapp')} Ask the desk instead</a>
        </div>
      </div>
    </div>
  </section>`;

  return layout({
    title: `${meta.fromCity} to ${meta.toCity} flights`,
    description: `Compare flights from ${meta.fromCity} to ${meta.toCity} on ${fmtDate(search.date)}.`,
    body,
    active: 'flights',
    bodyClass: 'page-flights',
  });
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

module.exports = { flightsPage, qs };
