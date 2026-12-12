'use strict';

const config = require('../config');
const { layout, icon, sectionHead, destinationCard, packageCard, whatsappUrl, breadcrumbs } = require('../lib/ui');
const { DESTINATIONS, PACKAGES, DEST_BY_CODE } = require('../lib/catalog');
const { money } = require('../lib/util');

function aboutPage() {
  const body = `
  <section class="page-head page-head--about">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'About' }])}
      <div class="about-hero">
        <div>
          <p class="eyebrow"><span></span>Our story</p>
          <h1>Two travellers.<br><em>One travel desk.</em></h1>
          <p class="section-copy">River &amp; Sky Travels started with a simple frustration — twenty browser tabs, a dozen fare comparisons, and still no confidence you’d found the best deal. So Harsh and Sahil built the desk they wanted to use.</p>
          <div class="hero-trust hero-trust--dark"><span>${icon('check')} Lowest price, matched</span><span>${icon('check')} Real people, not a queue</span><span>${icon('check')} One itinerary, one invoice</span></div>
        </div>
        <div class="about-stats">
          <div><strong>2</strong><span>founders on call</span></div>
          <div><strong>3</strong><span>core services</span></div>
          <div><strong>24/7</strong><span>WhatsApp support</span></div>
          <div><strong>100%</strong><span>custom itineraries</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="shell split-story">
      <div class="story-card story-card--art"><img src="/assets/art/hero.svg" alt="River and mountains"></div>
      <div>
        ${sectionHead({ eyebrow: 'The promise', title: 'The River &amp; Sky <em>guarantee.</em>', copy: 'Simple, in writing, no fine print.' })}
        <div class="promise-grid">
          <div><h3>${icon('shield')} Lowest price, guaranteed</h3><p>Show us a lower like-for-like fare or package price from another website, and we’ll match or beat it before you book.</p></div>
          <div><h3>${icon('spark')} Exclusive deals</h3><p>Fares, offers and room rates we can access through our consolidator and hotel partners — not just public booking sites.</p></div>
          <div><h3>${icon('phone')} Expert recommendations</h3><p>Advice from two people who have planned and taken these trips — including the bits that look good on Instagram but aren’t worth it.</p></div>
          <div><h3>${icon('whatsapp')} 24/7 personal support</h3><p>One WhatsApp thread with the desk, before, during and after the trip. Flight delayed at 2am? You have a number.</p></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--sand">
    <div class="shell">
      ${sectionHead({ eyebrow: 'Meet the crew', title: 'The people behind <em>your itinerary.</em>', copy: 'No call centre, no ticket numbers. You get the founders.' })}
      <div class="team-grid">
        <div class="team-card">
          <div class="team-top"><span class="team-initials">HR</span><span class="agent-id">RS-01</span></div>
          <h3>Harsh Rupani</h3><p class="team-role">Founder &amp; Travel Consultant</p>
          <p>Flights and holiday packages, with a sharp eye for the best fare on every route. The person who reads the fare rules so you don’t have to.</p>
          <div class="team-links"><a href="tel:+919930527837">${icon('phone')} +91 99305 27837</a><a href="${whatsappUrl('Hi Harsh, I need help with a booking.')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a><a href="mailto:harsh9rupani@gmail.com">${icon('mail')} Email</a></div>
        </div>
        <div class="team-card">
          <div class="team-top"><span class="team-initials">SA</span><span class="agent-id">RS-02</span></div>
          <h3>Sahil Ahuja</h3><p class="team-role">Founder &amp; Holidays</p>
          <p>Hotel picks, honeymoons and family holidays. The person who checks whether the “sea view” actually has a sea in it.</p>
          <div class="team-links"><a href="tel:+917021743042">${icon('phone')} +91 70217 43042</a><a href="${whatsappUrl('Hi Sahil, I need help planning a holiday.')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="shell values">
      <div>${icon('pin')}<h3>Based in Mumbai, booking everywhere</h3><p>Domestic and international departures, with partners on the ground in the destinations we sell most.</p></div>
      <div>${icon('card')}<h3>Paid properly, invoiced properly</h3><p>Online payments are processed by a regulated gateway. Every booking gets a clear invoice and payment trail.</p></div>
      <div>${icon('doc')}<h3>One desk, accountable</h3><p>We don’t hand you off after ticketing. Changes, cancellations and on-trip issues are our problem to solve.</p></div>
    </div>
  </section>`;

  return layout({ title: 'About us', description: 'Meet Harsh Rupani and Sahil Ahuja, the founders of River & Sky Travels.', body, active: 'about', bodyClass: 'page-about' });
}

function servicesPage() {
  const body = `
  <section class="page-head">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Services' }])}
      <p class="eyebrow"><span></span>What we do</p>
      <h1>Three services. <em>One accountable desk.</em></h1>
      <p class="section-copy">Book a single flight or hand over the whole trip. Every service includes a real person, a clear invoice and a price match on like-for-like quotes.</p>
    </div>
  </section>

  <section class="section" id="flights">
    <div class="shell service-detail">
      <div class="service-detail-copy">
        <p class="eyebrow"><span></span>01 · Flights</p>
        <h2>Fares that make sense <em>for the trip.</em></h2>
        <p>We compare total price, baggage, layovers and change rules — not just the headline fare. If a cheaper routing is genuinely better, we’ll say so. If it isn’t, we’ll tell you why.</p>
        <ul class="highlight-list">
          <li>${icon('check')} Domestic and international, economy to business</li>
          <li>${icon('check')} Flexible-date comparisons and fare-drop alerts</li>
          <li>${icon('check')} Group and multi-city bookings</li>
          <li>${icon('check')} Assisted booking for MakeMyTrip / consolidator fares</li>
        </ul>
        <a class="btn btn--primary" href="/flights">Search flights ${icon('arrow')}</a>
      </div>
      <div class="service-detail-art"><img src="/assets/art/dxb.svg" alt="Flight illustration"></div>
    </div>
  </section>

  <section class="section section--sand" id="hotels">
    <div class="shell service-detail service-detail--reverse">
      <div class="service-detail-copy">
        <p class="eyebrow"><span></span>02 · Hotels</p>
        <h2>Rooms chosen <em>for the traveller.</em></h2>
        <p>Connecting rooms for families, quiet floors for honeymooners, walkable locations for short city breaks. We check the details that booking sites bury.</p>
        <ul class="highlight-list">
          <li>${icon('check')} Budget to five-star, city to resort</li>
          <li>${icon('check')} Breakfast, cancellation and tax included upfront</li>
          <li>${icon('check')} Room reconfirmation after payment</li>
          <li>${icon('check')} Hotel + flight packages on one invoice</li>
        </ul>
        <a class="btn btn--primary" href="/hotels">Find a stay ${icon('arrow')}</a>
      </div>
      <div class="service-detail-art"><img src="/assets/art/mle.svg" alt="Hotel illustration"></div>
    </div>
  </section>

  <section class="section" id="holidays">
    <div class="shell service-detail">
      <div class="service-detail-copy">
        <p class="eyebrow"><span></span>03 · Holidays</p>
        <h2>Itineraries with <em>room to breathe.</em></h2>
        <p>Honeymoons, family trips and long weekends. We build the day-by-day plan around your pace — not a coach timetable — and stay reachable while you’re away.</p>
        <ul class="highlight-list">
          <li>${icon('check')} Custom itineraries, not fixed departures</li>
          <li>${icon('check')} Flights, stays, transfers and sightseeing</li>
          <li>${icon('check')} Visa guidance and travel insurance</li>
          <li>${icon('check')} On-trip WhatsApp support</li>
        </ul>
        <a class="btn btn--primary" href="/holidays">Browse holidays ${icon('arrow')}</a>
      </div>
      <div class="service-detail-art"><img src="/assets/art/dps.svg" alt="Holiday illustration"></div>
    </div>
  </section>

  <section class="cta-band"><div class="shell cta-inner"><div><p class="eyebrow"><span></span>Not sure which?</p><h2>Tell us the trip. <em>We’ll pick the pieces.</em></h2></div><div class="cta-actions"><a class="btn btn--primary" href="/contact">Get a quote ${icon('arrow')}</a><a class="btn btn--whatsapp" href="${whatsappUrl()}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a></div></div></section>`;

  return layout({ title: 'Services', description: 'Flights, hotels and custom holiday planning from River & Sky Travels.', body, active: 'services', bodyClass: 'page-services' });
}

function destinationsPage() {
  const sections = DESTINATIONS.map((dest) => {
    const pkgs = PACKAGES.filter((p) => p.code === dest.code);
    return `<section class="dest-section" id="${dest.code.toLowerCase()}">
      <div class="dest-section-art"><img src="/assets/art/${dest.code.toLowerCase()}.svg" alt="${esc(dest.city)}" loading="lazy"><span class="dest-code">${dest.code}</span></div>
      <div class="dest-section-copy">
        <p class="eyebrow"><span></span>${esc(dest.region)} · ${esc(dest.country)}</p>
        <h2>${esc(dest.title)}</h2>
        <p class="dest-tagline">${esc(dest.tagline)}</p>
        <p>${esc(dest.blurb)}</p>
        <dl class="dest-facts"><div><dt>Best time</dt><dd>${esc(dest.bestTime)}</dd></div><div><dt>Visa</dt><dd>${esc(dest.visa)}</dd></div>${config.sampleMode ? `<div><dt>Flights from</dt><dd>${esc(dest.flightFrom)}</dd></div>` : ''}<div><dt>Currency</dt><dd>${esc(dest.currency)}</dd></div></dl>
        <div class="dest-actions"><a class="btn btn--primary btn--small" href="/flights?to=${dest.code}">Flight prices ${icon('arrow')}</a><a class="btn btn--outline btn--small" href="/hotels?dest=${dest.code}">Hotels</a>${pkgs.length ? `<a class="btn btn--outline btn--small" href="/holidays?dest=${dest.code}">${pkgs.length} package${pkgs.length > 1 ? 's' : ''}</a>` : ''}</div>
      </div>
    </section>`;
  }).join('');

  const body = `
  <section class="page-head">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Destinations' }])}
      <p class="eyebrow"><span></span>Where to next</p>
      <h1>Places we know <em>by heart.</em></h1>
      <p class="section-copy">Eight destinations we book most, with honest notes on the best season, the visa reality and what a flight should cost.</p>
    </div>
  </section>
  <div class="shell dest-page-grid">${DESTINATIONS.slice(0, 8).map((d, i) => destinationCard(d, i)).join('')}</div>
  <div class="shell dest-sections">${sections}</div>`;

  return layout({ title: 'Destinations', description: 'Dubai, Bali, Kerala, Goa, Maldives, Kashmir, Thailand and Singapore — honest guides from the desk.', body, active: 'destinations', bodyClass: 'page-destinations' });
}

function contactPage({ sent = false, service = '' } = {}) {
  const body = `
  <section class="page-head page-head--contact">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Contact' }])}
      <div class="contact-layout">
        <div>
          <p class="eyebrow"><span></span>Get a free quote</p>
          <h1>Tell us about<br><em>the trip.</em></h1>
          <p class="section-copy">Dates, destination, budget, who’s travelling — the more you share, the sharper the quote. We reply on WhatsApp or email, usually within a few hours.</p>
          <div class="contact-direct">
            <a href="${whatsappUrl()}" target="_blank" rel="noopener"><span>${icon('whatsapp')}</span><div><strong>WhatsApp the desk</strong><small>Fastest · 24/7 for urgent travel</small></div></a>
            <a href="tel:+919930527837"><span>${icon('phone')}</span><div><strong>+91 99305 27837</strong><small>Harsh · flights &amp; holidays</small></div></a>
            <a href="tel:+917021743042"><span>${icon('phone')}</span><div><strong>+91 70217 43042</strong><small>Sahil · hotels &amp; holidays</small></div></a>
            <a href="mailto:harsh9rupani@gmail.com"><span>${icon('mail')}</span><div><strong>harsh9rupani@gmail.com</strong><small>Email · attachments welcome</small></div></a>
          </div>
        </div>
        <div class="contact-card">
          ${sent ? `<div class="pay-done-icon">${icon('check')}</div><h2>Thanks — we’ve got it.</h2><p>The desk will reply on WhatsApp or email. If it’s urgent, message us directly.</p><a class="btn btn--whatsapp btn--wide" href="${whatsappUrl()}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp now</a>` : `<form method="post" action="/contact" class="contact-form">
            <input type="hidden" name="source" value="contact-page">
            <div class="form-grid">
              <label class="field span6"><span>Full name</span><input type="text" name="name" required autocomplete="name"></label>
              <label class="field span6"><span>Mobile / WhatsApp</span><input type="tel" name="phone" required autocomplete="tel"></label>
              <label class="field span6"><span>Email</span><input type="email" name="email" autocomplete="email"></label>
              <label class="field span6"><span>Destination</span><input type="text" name="destination" placeholder="Bali, Dubai, Kerala..."></label>
              <label class="field span6"><span>Travel dates</span><input type="text" name="travel_dates" placeholder="12–18 Feb, flexible"></label>
              <label class="field span6"><span>Interested in</span><select name="service"><option${service === 'Flight' ? ' selected' : ''}>Flight</option><option${service === 'Hotel' ? ' selected' : ''}>Hotel</option><option${service === 'Holiday' ? ' selected' : ''}>Complete holiday package</option><option${!service ? ' selected' : ''}>Not sure yet</option></select></label>
              <label class="field span6"><span>Budget per person <em>optional</em></span><input type="text" name="budget" placeholder="₹60,000"></label>
              <label class="field span6"><span>Travellers</span><input type="number" name="pax" min="1" max="30" value="2"></label>
            </div>
            <label class="field"><span>Anything else?</span><textarea name="message" rows="3" placeholder="Honeymoon, kids’ ages, must-do experiences..."></textarea></label>
            <button class="btn btn--primary btn--wide" type="submit">Send &amp; get the best price ${icon('arrow')}</button>
            <p class="pay-fine">No spam, no autoresponder loop. A founder reads this.</p>
          </form>`}
        </div>
      </div>
    </div>
  </section>
  <section class="section section--sand section--tight">
    <div class="shell contact-bottom">
      <div>${icon('clock')}<h3>Desk hours</h3><p>Monday–Sunday, 9:00–21:00 IST. WhatsApp monitored 24/7 for travellers already on the road.</p></div>
      <div>${icon('pin')}<h3>Based in</h3><p>Mumbai, Maharashtra, India. We book domestic and international departures.</p></div>
      <div>${icon('shield')}<h3>Price match</h3><p>Send a genuine like-for-like quote from any other site. We’ll match or beat it.</p></div>
    </div>
  </section>`;

  return layout({ title: 'Contact', description: 'Get a free flight, hotel or holiday quote from River & Sky Travels.', body, active: 'contact', bodyClass: 'page-contact' });
}

function legalPage(kind) {
  const pages = {
    terms: {
      title: 'Terms & conditions',
      intro: 'These terms govern bookings made through River & Sky Travels (R & S Travels). They are a practical summary; the supplier’s fare rules and the signed booking confirmation also apply.',
      sections: [
        ['1. Who you are booking with', 'River & Sky Travels is a travel agency operated by R & S Travels, Mumbai, India. We act as an agent for airlines, hotels, consolidators and destination partners. The supplier’s terms, fare rules and cancellation policy apply to the service you buy.'],
        ['2. Quotes and pricing', 'Prices are quoted in Indian Rupees and are subject to availability at the time of confirmation. A quote is not a reservation. Fares can change until ticketed and paid. Taxes, fees and supplier charges are shown as clearly as the supplier provides them.'],
        ['3. Payments', 'Online payments are processed by our payment gateway. We do not store card details. For UPI or bank transfers, the booking is confirmed only after the desk verifies the credit. Please use the booking reference in the payment note.'],
        ['4. Tickets, vouchers and documents', 'Tickets and vouchers are issued after full payment (or the agreed deposit). It is your responsibility to check names, dates, times, baggage and routing immediately and tell us about any error before travel.'],
        ['5. Passports, visas and health', 'You are responsible for valid passports, visas, permits and health requirements. We can guide you, but we cannot guarantee a visa or entry. Denied boarding or entry is not a refundable event under supplier rules.'],
        ['6. Changes and cancellations', 'Changes and cancellations are governed by the supplier’s rules and any service fee disclosed at booking. Requests must come in writing from the lead traveller. Refunds are processed after the supplier credits us.'],
        ['7. Liability', 'We are not the operator of flights, hotels or transport. We are not liable for delays, cancellations, strikes, weather, force majeure or supplier failures, except to assist you in pursuing the supplier’s remedy. Our liability for our own service error is limited to the service fee we charged.'],
        ['8. Governing law', 'These terms are governed by Indian law. Disputes are subject to the courts at Mumbai, Maharashtra.'],
      ],
      note: 'This is a working template. Have it reviewed by your lawyer and align it with your supplier and payment contracts before going live.',
    },
    privacy: {
      title: 'Privacy policy',
      intro: 'We collect only what we need to quote, book and support your trip.',
      sections: [
        ['What we collect', 'Contact details, traveller names and document details needed for booking, payment references, and the communications you send us. For corporate invoices, company name and GSTIN.'],
        ['Why we collect it', 'To quote and book travel, issue tickets and invoices, process payments, provide support, meet legal and accounting obligations, and (only with consent) send relevant offers.'],
        ['Who we share it with', 'Airlines, hotels, consolidators, visa and transfer partners, and our payment gateway — only what is needed to deliver the service. We do not sell personal data.'],
        ['How long we keep it', 'Booking and payment records are kept for the period required by tax and accounting law. Marketing consent can be withdrawn at any time.'],
        ['Your choices', 'Write to harsh9rupani@gmail.com to access, correct or delete your data, subject to legal record-keeping duties.'],
        ['Security', 'Access is restricted to the two partners and authorised desk staff. Online payments are handled by a PCI-DSS compliant gateway; we do not store card numbers.'],
      ],
      note: 'Template policy. Adapt it to your actual tools (Gmail, Razorpay, Google Sheets) and have it reviewed for Indian data-protection compliance.',
    },
    'refund-policy': {
      title: 'Cancellation & refunds',
      intro: 'Travel supplier rules decide the refund. Our job is to tell you the rule before you book and chase the money after.',
      sections: [
        ['Before you book', 'Every fare and room rate has its own cancellation rule. We show the key rule on the booking page and confirm it on the invoice. If you need flexibility, ask for a refundable fare — it costs more, and we will say so.'],
        ['How to cancel', 'Message the desk on WhatsApp or email with the booking reference. We acknowledge in writing and raise the cancellation with the supplier. Do not assume a booking is cancelled until you receive our written confirmation.'],
        ['Airline refunds', 'Refunds follow the airline’s fare rules, including cancellation charges, taxes and any unused-sector rules. Some low fares are non-refundable except for taxes.'],
        ['Hotel refunds', 'Hotel refunds follow the rate’s cancellation window. No-shows and late cancellations may be charged the first night or the full stay.'],
        ['Package refunds', 'For custom holidays, supplier deposits and non-refundable components are deducted. Our planning fee, once documents are issued, is non-refundable.'],
        ['Timelines', 'Supplier refunds typically take 7–21 working days after approval, and card/bank credits can take a further 5–7 working days. We share the supplier credit note and the refund reference.'],
        ['Service fees', 'Our booking or service fee is separate from the supplier fare and is non-refundable once the ticket or voucher is issued.'],
        ['Chargebacks', 'Please talk to us before raising a chargeback. A chargeback does not cancel the supplier booking; supplier cancellation charges may still apply.'],
      ],
      note: 'Template policy. Replace timelines and fees with the exact terms in your supplier and gateway contracts.',
    },
  };
  const page = pages[kind];
  const body = `
  <section class="page-head page-head--compact">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: page.title }])}
      <h1>${esc(page.title)}</h1>
      <p class="results-sub">Last updated ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
    </div>
  </section>
  <section class="section section--tight">
    <div class="shell legal-page">
      <p class="legal-intro">${esc(page.intro)}</p>
      ${page.sections.map(([heading, text]) => `<div class="legal-block"><h2>${esc(heading)}</h2><p>${esc(text)}</p></div>`).join('')}
      <div class="legal-note">${icon('doc')} ${esc(page.note)}</div>
    </div>
  </section>`;
  return layout({ title: page.title, description: page.intro, body, active: '', bodyClass: 'page-legal' });
}

function notFoundPage() {
  const body = `
  <section class="notfound">
    <div class="shell">
      <p class="eyebrow"><span></span>404</p>
      <h1>This route <em>doesn’t exist.</em></h1>
      <p>The page may have moved, or the link had a typo. The search box still works.</p>
      <div class="notfound-actions"><a class="btn btn--primary" href="/">Back to home ${icon('arrow')}</a><a class="btn btn--outline" href="/contact">Talk to the desk</a></div>
    </div>
  </section>`;
  return layout({ title: 'Page not found', description: 'Page not found', body, active: '', bodyClass: 'page-404' });
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

module.exports = { aboutPage, servicesPage, destinationsPage, contactPage, legalPage, notFoundPage };
