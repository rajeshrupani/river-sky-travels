'use strict';

const { layout, icon, sectionHead, searchPanel, destinationCard, packageCard, whatsappUrl } = require('../lib/ui');
const { DESTINATIONS, PACKAGES, AIRPORT_BY_CODE } = require('../lib/catalog');
const { money } = require('../lib/util');

function homePage() {
  const body = `
  <section class="hero">
    <div class="hero-art"><img src="/assets/art/hero.svg" alt="River winding towards a mountain skyline at dusk" fetchpriority="high"></div>
    <div class="hero-scrim"></div>
    <div class="shell hero-inner">
      <div class="hero-copy">
        <p class="eyebrow eyebrow--light"><span></span>Domestic &amp; international departures</p>
        <h1>Explore more,<br><em>worry less.</em></h1>
        <p class="hero-lead">Flights, hotels and holidays planned around you — the right fare, the right room, and a real person on WhatsApp when plans move.</p>
        <div class="hero-trust">
          <span>${icon('check')} Lowest price, matched</span>
          <span>${icon('check')} One desk, start to finish</span>
          <span>${icon('check')} Secure online payment</span>
        </div>
      </div>
      ${searchPanel('flights', {})}
      <div class="hero-strip">
        <div><strong>2</strong><span>founders on call</span></div>
        <div><strong>3</strong><span>ways to travel</span></div>
        <div><strong>24/7</strong><span>WhatsApp support</span></div>
        <div><strong>100%</strong><span>custom itineraries</span></div>
      </div>
    </div>
  </section>

  <div class="route-ticker" aria-hidden="true">
    <div class="ticker-track">
      ${['BOM → DXB', 'BOM → DPS', 'BOM → BKK', 'BOM → SIN', 'BOM → MLE', 'BOM → GOI', 'DEL → SXR', 'BLR → COK', 'BOM → LHR']
        .map((r) => `<span>${icon('plane')} ${r}</span>`).join('')}
      ${['BOM → DXB', 'BOM → DPS', 'BOM → BKK', 'BOM → SIN', 'BOM → MLE', 'BOM → GOI', 'DEL → SXR', 'BLR → COK', 'BOM → LHR']
        .map((r) => `<span>${icon('plane')} ${r}</span>`).join('')}
    </div>
  </div>

  <section class="section" id="services">
    <div class="shell">
      ${sectionHead({
        eyebrow: 'One trip, three legs',
        title: 'Everything between <em>take-off</em> and the way home.',
        copy: 'Book one piece or hand us the whole trip. The same desk handles the fare, the room and the transfers — so nobody says “that’s not my department”.',
        align: 'split',
      })}
      <div class="service-grid">
        <a class="service-card" href="/flights">
          <span class="service-index">01</span>
          <div class="service-icon">${icon('plane')}</div>
          <h3>Flights</h3>
          <p>Domestic and international fares, flexible dates, fare-drop alerts and a price match on like-for-like itineraries.</p>
          <ul><li>Best-fare search across airlines</li><li>Date flexibility &amp; alternatives</li><li>Assisted booking when a fare needs a human</li></ul>
          <span class="text-link">Search flights ${icon('arrow')}</span>
        </a>
        <a class="service-card" href="/hotels">
          <span class="service-index">02</span>
          <div class="service-icon">${icon('hotel')}</div>
          <h3>Hotels</h3>
          <p>Hand-picked stays from homestays to five-star resorts — vetted for the location, the breakfast and the check-in experience.</p>
          <ul><li>Budget to luxury, city to resort</li><li>Family and couple-friendly rooms</li><li>Rates off public sites where available</li></ul>
          <span class="text-link">Find a stay ${icon('arrow')}</span>
        </a>
        <a class="service-card" href="/holidays">
          <span class="service-index">03</span>
          <div class="service-icon">${icon('palm')}</div>
          <h3>Holidays</h3>
          <p>Honeymoons, family trips and group tours planned end to end — flights, stays, transfers and the things worth doing.</p>
          <ul><li>Custom day-by-day itineraries</li><li>Flights + stays + transfers</li><li>One point of contact on the trip</li></ul>
          <span class="text-link">Plan a holiday ${icon('arrow')}</span>
        </a>
      </div>
    </div>
  </section>

  <section class="section section--sand" id="destinations">
    <div class="shell">
      ${sectionHead({
        eyebrow: 'Boarding soon',
        title: 'A few favourites, <em>already</em> priced.',
        copy: 'These are the routes our desk books most. Every package is customised, so treat the price as the starting line, not the ceiling.',
        align: 'split',
      })}
      <div class="dest-grid">
        ${DESTINATIONS.slice(0, 8).map((d, i) => destinationCard(d, i)).join('')}
      </div>
      <div class="section-cta"><a class="btn btn--outline" href="/destinations">All destinations ${icon('arrow')}</a></div>
    </div>
  </section>

  <section class="promise-band">
    <div class="shell">
      <div class="promise-copy">
        <p class="eyebrow eyebrow--light"><span></span>The promise</p>
        <h2>Found it cheaper?<br><em>We’ll match it.</em></h2>
        <p>Send us a genuine like-for-like quote — same dates, same inclusions, same cabin or room class — and we’ll match it or beat it before you book.</p>
        <a class="btn btn--light" href="/contact">Claim a price match ${icon('arrow')}</a>
      </div>
      <div class="promise-list">
        <div><span>01</span><h3>Best price</h3><p>A fare or package price we can’t match? We’ll say so — and tell you why.</p></div>
        <div><span>02</span><h3>Real people</h3><p>No bots, no queues. The founders answer the WhatsApp number.</p></div>
        <div><span>03</span><h3>One itinerary</h3><p>Flights, rooms, transfers and sightseeing on one confirmation.</p></div>
        <div><span>04</span><h3>Paid safely</h3><p>Pay online by card, UPI or netbanking — or to our verified bank account.</p></div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="shell">
      ${sectionHead({ eyebrow: 'How it works', title: 'From “where to?” to <em>boarding pass</em>, in three steps.', align: 'split' })}
      <div class="steps">
        <div class="step"><span class="step-num">1</span><h3>Tell us the shape of the trip</h3><p>Search a route or send a WhatsApp with your dates, budget and who’s travelling. We’ll come back with options, not a brochure.</p></div>
        <div class="step"><span class="step-num">2</span><h3>Pick the fare that fits</h3><p>Compare total price, baggage and change rules. We’ll flag the cheaper alternative if it’s genuinely better.</p></div>
        <div class="step"><span class="step-num">3</span><h3>Pay, get confirmed, travel</h3><p>Pay securely online or by bank transfer. Your ticket and invoice land by email, and we stay on WhatsApp through the trip.</p></div>
      </div>
    </div>
  </section>

  <section class="section section--ink">
    <div class="shell founders">
      <div class="founders-copy">
        <p class="eyebrow eyebrow--light"><span></span>Meet the crew</p>
        <h2>Two travellers,<br><em>one travel desk.</em></h2>
        <p>Harsh and Sahil started River &amp; Sky after one too many trips planned across twenty browser tabs. You get both of them — not a call centre.</p>
        <a class="btn btn--light" href="/about">Our story ${icon('arrow')}</a>
      </div>
      <div class="founder-cards">
        <div class="founder-card">
          <span class="founder-initials">HR</span>
          <p class="agent-id">Agent ID · RS-01</p>
          <h3>Harsh Rupani</h3>
          <p class="founder-role">Founder &amp; Travel Consultant</p>
          <p>Flights and holiday packages, with a sharp eye for the best fare on every route.</p>
          <div class="founder-links"><a href="${whatsappUrl('Hi Harsh, I need help with a booking.')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a><a href="mailto:harsh9rupani@gmail.com">${icon('mail')} Email</a></div>
        </div>
        <div class="founder-card">
          <span class="founder-initials">SA</span>
          <p class="agent-id">Agent ID · RS-02</p>
          <h3>Sahil Ahuja</h3>
          <p class="founder-role">Founder &amp; Holidays</p>
          <p>Hotel picks, honeymoons and family holidays — the person who reads the fine print on a room rate.</p>
          <div class="founder-links"><a href="${whatsappUrl('Hi Sahil, I need help planning a holiday.')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a></div>
        </div>
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="shell cta-inner">
      <div><p class="eyebrow"><span></span>Ready when you are</p><h2>Tell us where. <em>We’ll handle the rest.</em></h2></div>
      <div class="cta-actions"><a class="btn btn--primary" href="/contact">Plan my trip ${icon('arrow')}</a><a class="btn btn--whatsapp" href="${whatsappUrl()}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp us</a></div>
    </div>
  </section>

  <section class="section section--tight">
    <div class="shell">
      ${sectionHead({ eyebrow: 'Start with a package', title: 'Curated trips, <em>ready to tweak.</em>', copy: 'Every itinerary below is a starting point — change a hotel, add a day, or ask us to build it from scratch.' })}
      <div class="package-grid">${PACKAGES.slice(0, 3).map((p, i) => packageCard(p, i)).join('')}</div>
    </div>
  </section>`;

  return layout({
    title: 'Flights, Hotels & Holidays',
    description: 'River & Sky Travels — flights, hotels and custom holidays, domestic and international. Lowest price matched, real people on WhatsApp, secure online payment.',
    body,
    active: '',
    over: true,
    bodyClass: 'page-home',
  });
}

module.exports = { homePage };
