'use strict';

const config = require('../config');
const {
  esc, money, fmtDate, fmtTime, duration, initials, isoDate,
} = require('../lib/util');
const { layout, icon, breadcrumbs, statusPill, whatsappUrl } = require('../lib/ui');

function steps(active) {
  const items = [
    { key: 'review', label: 'Review' },
    { key: 'details', label: 'Travellers' },
    { key: 'pay', label: 'Payment' },
  ];
  return `<ol class="steps-trail">${items
    .map((item, index) => {
      const state = item.key === active ? 'is-active' : items.findIndex((x) => x.key === active) > index ? 'is-done' : '';
      return `<li class="${state}"><span>${state === 'is-done' ? icon('check') : index + 1}</span>${item.label}</li>`;
    })
    .join('')}</ol>`;
}

function flightSummary(offer, fare, search, { compact = false } = {}) {
  const safeFare = fare || (offer.fares && offer.fares[0]) || {
    name: offer.fareName || 'Saver',
    baggage: offer.baggage || '15 kg',
    refundable: Boolean(offer.refundable),
  };
  const returnLeg = offer.tripType === 'round' && offer.returnFlight
    ? `<div class="sum-leg"><span class="sum-leg-label">Return</span><div class="sum-times"><strong>${offer.returnFlight.departTime}</strong><span>${offer.returnFlight.departTime ? fmtDate(offer.returnFlight.depart, { short: true }) : ''}</span></div><div class="sum-route"><i></i><small>${offer.returnFlight.duration} · ${offer.returnFlight.stops ? '1 stop' : 'Non-stop'}</small></div><div class="sum-times"><strong>${offer.returnFlight.arriveTime}</strong><span>${fmtDate(offer.returnFlight.arrive, { short: true })}</span></div></div>`
    : '';
  return `<div class="sum-card">
    <div class="sum-top"><span class="airline-badge" style="--air:#063B4A">${esc(offer.code)}</span><div><strong>${esc(offer.airline)}</strong><span>${esc(offer.flightNo)} · ${esc(offer.cabinLabel)} · ${esc(safeFare.name)} fare</span></div><span class="sum-type">${offer.tripType === 'round' ? 'Round trip' : 'One way'}</span></div>
    <div class="sum-leg">
      <span class="sum-leg-label">Outbound</span>
      <div class="sum-times"><strong>${offer.departTime}</strong><span>${fmtDate(offer.depart, { short: true })}</span></div>
      <div class="sum-route"><i></i><small>${offer.duration} · ${offer.stops ? '1 stop' : 'Non-stop'}</small></div>
      <div class="sum-times"><strong>${offer.arriveTime}${offer.arriveDayOffset ? '<sup>+1</sup>' : ''}</strong><span>${fmtDate(offer.arrive, { short: true })}</span></div>
      <div class="sum-airports"><span>${offer.from} · ${esc(offer.fromCity)}</span><span>${offer.to} · ${esc(offer.toCity)}</span></div>
    </div>
    ${returnLeg}
    <div class="sum-facts"><span>${icon('clock')} ${offer.duration}</span><span>${icon('shield')} ${esc(safeFare.baggage)}</span><span>${safeFare.refundable ? 'Refundable' : 'Non-refundable'}</span></div>
  </div>`;
}

function hotelSummary(hotel, room, search) {
  return `<div class="sum-card">
    <div class="sum-hotel"><img src="/assets/art/${esc(hotel.destinationCode).toLowerCase()}.svg" alt=""><div><span class="sum-type">${'★'.repeat(hotel.stars)} · ${esc(hotel.area)}</span><h3>${esc(hotel.name)}</h3><p>${esc(hotel.destination)}</p></div></div>
    <div class="sum-leg sum-leg--plain">
      <div class="sum-date"><span>Check-in</span><strong>${fmtDate(search.checkIn)}</strong><small>from 2:00 pm</small></div>
      <div class="sum-nights"><i></i><small>${search.nights} night${search.nights > 1 ? 's' : ''}</small></div>
      <div class="sum-date"><span>Check-out</span><strong>${fmtDate(search.checkOut)}</strong><small>until 11:00 am</small></div>
    </div>
    <div class="sum-facts"><span>${icon('hotel')} ${esc(room.name)}</span><span>${icon('users')} ${search.guests} guest${search.guests > 1 ? 's' : ''} · ${search.rooms} room${search.rooms > 1 ? 's' : ''}</span><span>${esc(hotel.cancellation)}</span></div>
  </div>`;
}

function holidaySummary(pkg, travellers) {
  return `<div class="sum-card">
    <div class="sum-hotel"><img src="/assets/art/${esc(pkg.code).toLowerCase()}.svg" alt=""><div><span class="sum-type">${esc(pkg.theme)} · ${pkg.nights} nights</span><h3>${esc(pkg.title)}</h3><p>${esc(pkg.subtitle)}</p></div></div>
    <div class="sum-facts"><span>${icon('users')} ${travellers} traveller${travellers > 1 ? 's' : ''}</span><span>${icon('calendar')} ${pkg.days} days</span><span>Private departure</span></div>
  </div>`;
}

function priceCard({ totals, cta = '', note = '', extra = '' }) {
  return `<div class="price-card">
    <h3>Price summary</h3>
    <div class="price-row"><span>Base fare</span><span>${money(totals.subtotal ?? totals.base_amount)}</span></div>
    ${totals.taxes ? `<div class="price-row"><span>Taxes</span><span>${money(totals.taxes)}</span></div>` : ''}
    ${totals.fee ? `<div class="price-row"><span>Booking fee</span><span>${money(totals.fee)}</span></div>` : ''}
    ${totals.discount ? `<div class="price-row price-row--discount"><span>Discount</span><span>− ${money(totals.discount)}</span></div>` : ''}
    <div class="price-total"><span>Total</span><strong>${money(totals.total)}</strong></div>
    ${note ? `<p class="price-note">${note}</p>` : ''}
    ${cta}
    ${extra}
  </div>`;
}

function bookingPage({ quote, error = '', form = {} }) {
  const payload = quote.payload;
  let summary = '';
  let paxCount = 1;
  let priceTotals = payload.totals;
  let title = '';
  let subtitle = '';
  if (quote.type === 'flight') {
    paxCount = payload.search.pax;
    summary = flightSummary(payload.offer, payload.fare, payload.search);
    title = `${payload.offer.fromCity} to ${payload.offer.toCity}`;
    subtitle = `${fmtDate(payload.search.date)}${payload.search.returnDate ? ` – ${fmtDate(payload.search.returnDate)}` : ''} · ${payload.offer.airline}`;
  } else if (quote.type === 'hotel') {
    paxCount = Number(payload.search.guests) || 1;
    summary = hotelSummary(payload.hotel, payload.room, payload.search);
    title = payload.hotel.name;
    subtitle = `${fmtDate(payload.search.checkIn)} – ${fmtDate(payload.search.checkOut)}`;
  } else {
    paxCount = payload.pax;
    summary = holidaySummary(payload.pkg, payload.pax);
    title = payload.pkg.title;
    subtitle = `${payload.pkg.nights} nights · ${payload.pkg.days} days`;
  }

  const rows = [];
  for (let i = 0; i < paxCount; i += 1) {
    const type = quote.type === 'flight'
      ? i < payload.search.adults ? 'Adult' : i < payload.search.adults + payload.search.children ? 'Child' : 'Infant'
      : quote.type === 'hotel' ? 'Guest' : 'Traveller';
    rows.push(`<div class="pax-row">
      <span class="pax-index">${i + 1}</span>
      <label class="field"><span>Full name <em>as on ID</em></span><input type="text" name="pax_name_${i}" value="${esc(form[`pax_name_${i}`] || '')}" placeholder="First and last name" required autocomplete="off"></label>
      <label class="field"><span>Type</span><input type="text" value="${type}" readonly></label>
      ${quote.type === 'flight' ? `<label class="field"><span>Date of birth</span><input type="date" name="pax_dob_${i}" value="${esc(form[`pax_dob_${i}`] || '')}"></label><label class="field"><span>Gender</span><select name="pax_gender_${i}"><option value="">Select</option><option ${form[`pax_gender_${i}`] === 'M' ? 'selected' : ''} value="M">Male</option><option ${form[`pax_gender_${i}`] === 'F' ? 'selected' : ''} value="F">Female</option><option ${form[`pax_gender_${i}`] === 'O' ? 'selected' : ''} value="O">Other</option></select></label>` : ''}
    </div>`);
  }

  const body = `
  <section class="page-head page-head--compact">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Book' }])}
      ${steps('details')}
      <h1 class="book-title">Who’s <em>travelling?</em></h1>
      <p class="results-sub">${esc(title)} · ${esc(subtitle)}</p>
    </div>
  </section>

  <section class="booking-section">
    <div class="shell booking-layout">
      <div class="booking-main">
        ${error ? `<div class="alert alert--error">${icon('close')} ${esc(error)}</div>` : ''}
        <form method="post" action="/book" class="booking-form" id="booking-form">
          <input type="hidden" name="q" value="${esc(quote.id)}">
          <div class="panel">
            <div class="panel-head"><h2>Traveller details</h2><p>Names must match the government ID used at check-in.</p></div>
            ${quote.type === 'holiday' ? `<label class="field holiday-date"><span>Preferred travel date</span><input type="date" name="travel_date" value="${esc(form.travel_date || '')}" min="${isoDate(new Date())}" required></label>` : ''}
            <div class="pax-list">${rows.join('')}</div>
          </div>

          <div class="panel">
            <div class="panel-head"><h2>Contact details</h2><p>Your ticket, voucher and payment receipt go here.</p></div>
            <div class="form-grid">
              <label class="field span6"><span>Email address</span><input type="email" name="email" value="${esc(form.email || '')}" placeholder="you@example.com" required autocomplete="email"></label>
              <label class="field span3"><span>Mobile number</span><input type="tel" name="phone" value="${esc(form.phone || '')}" placeholder="10-digit mobile" required autocomplete="tel"></label>
              <label class="field span3"><span>City</span><input type="text" name="city" value="${esc(form.city || '')}" placeholder="Mumbai" autocomplete="address-level2"></label>
            </div>
            <label class="check-line"><input type="checkbox" name="whatsapp" value="yes" ${form.whatsapp !== 'no' ? 'checked' : ''}> Send booking updates on WhatsApp</label>
          </div>

          <div class="panel">
            <div class="panel-head"><h2>GST invoice <span class="optional">optional</span></h2><p>For company billing. Leave blank for a personal invoice.</p></div>
            <details class="gst-details">
              <summary>Add company &amp; GSTIN ${icon('chevron')}</summary>
              <div class="form-grid">
                <label class="field span6"><span>Company name</span><input type="text" name="company" value="${esc(form.company || '')}"></label>
                <label class="field span6"><span>GSTIN</span><input type="text" name="gstin" value="${esc(form.gstin || '')}" maxlength="15" placeholder="15-character GSTIN"></label>
              </div>
            </details>
          </div>

          <div class="panel">
            <div class="panel-head"><h2>Anything we should know?</h2><p>Meal requests, accessibility, celebrations — we’ll try.</p></div>
            <label class="field"><span>Special requests</span><textarea name="notes" rows="3" placeholder="Optional">${esc(form.notes || '')}</textarea></label>
            <label class="check-line check-line--terms"><input type="checkbox" name="terms" value="yes" required> I have read and accept the <a href="/terms" target="_blank">terms</a> and <a href="/refund-policy" target="_blank">cancellation policy</a>.</label>
          </div>

          <div class="booking-submit">
            <button class="btn btn--primary btn--large" type="submit">Continue to payment ${icon('arrow')}</button>
            <p>You’ll review the total before paying. Fares held for 40 minutes.</p>
          </div>
        </form>
      </div>

      <aside class="booking-aside">
        ${summary}
        ${priceCard({ totals: priceTotals, note: 'Total for all travellers, including taxes and fees.' })}
        <div class="assurance-card">
          <div><span>${icon('shield')}</span><p><strong>Secure payment</strong><br>Card, UPI or netbanking</p></div>
          <div><span>${icon('phone')}</span><p><strong>Need help?</strong><br><a href="${whatsappUrl('Hi, I need help completing a booking.')}" target="_blank" rel="noopener">WhatsApp the desk</a></p></div>
        </div>
      </aside>
    </div>
  </section>`;

  return layout({ title: 'Complete your booking', description: 'Enter traveller details and continue to payment.', body, active: '', bodyClass: 'page-book' });
}

function payPage({ booking, error = '', notice = '' }) {
  const balance = booking.balance;
  const isPaid = booking.payment_status === 'paid' || balance < 1;
  const awaiting = booking.payment_status === 'verification_pending';
  const meta = booking.meta || {};
  let summary = '';
  let travelLine = '';
  if (booking.service_type === 'flight' && meta.offer) {
    summary = flightSummary(meta.offer, meta.fare || (meta.offer.fares && meta.offer.fares[0]) || null, meta.search || { date: booking.travel_date });
    travelLine = `${meta.offer.fromCity || meta.offer.from} → ${meta.offer.toCity || meta.offer.to} · ${fmtDate(booking.travel_date)}`;
  } else if (booking.service_type === 'hotel' && meta.hotel) {
    summary = hotelSummary({ ...meta.hotel, stars: meta.hotel.stars || 4, destinationCode: meta.hotel.destinationCode || 'GOI', area: meta.hotel.area, name: meta.hotel.name, destination: meta.hotel.destination || meta.hotel.area, cancellation: meta.hotel.cancellation || 'Free cancellation as per rate' }, meta.room || { name: meta.hotel.room }, { checkIn: meta.hotel.checkIn, checkOut: meta.hotel.checkOut, nights: meta.hotel.nights, guests: meta.hotel.guests, rooms: meta.hotel.rooms || 1 });
    travelLine = `${meta.hotel.name} · ${fmtDate(booking.travel_date)}`;
  } else if (booking.service_type === 'holiday' && meta.package) {
    summary = holidaySummary(meta.package, booking.pax);
    travelLine = `${meta.package.title} · ${booking.pax} traveller${booking.pax > 1 ? 's' : ''}`;
  } else {
    summary = `<div class="sum-card"><div class="sum-top"><div><strong>${esc(booking.destination || 'Booking')}</strong><span>${esc(booking.service_type)}</span></div></div></div>`;
  }

  const heldUntil = new Date(new Date(booking.created_at).getTime() + 40 * 60000);
  const provider = config.payments.provider;
  const isDemo = !config.payments.enabled && config.sampleMode;
  const canPayOnline = config.payments.enabled || isDemo;
  const gatewayLabel = config.payments.label;

  const body = `
  <section class="page-head page-head--compact">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Payment' }])}
      ${steps('pay')}
      <div class="results-title">
        <div><p class="eyebrow"><span></span>Booking ${esc(booking.id)}</p><h1>${isPaid ? 'You’re <em>confirmed.</em>' : 'Complete your <em>payment.</em>'}</h1><p class="results-sub">${esc(travelLine)}</p></div>
        <span class="hold-note">${icon('clock')} ${isPaid ? 'Paid in full' : `Fare held until ${fmtTime(heldUntil)}`}</span>
      </div>
    </div>
  </section>

  <section class="payment-section">
    <div class="shell booking-layout">
      <div class="booking-main">
        ${error ? `<div class="alert alert--error">${icon('close')} ${esc(error)}</div>` : ''}
        ${notice ? `<div class="alert alert--success">${icon('check')} ${esc(notice)}</div>` : ''}

        ${isPaid ? `<div class="panel pay-done">
          <div class="pay-done-icon">${icon('check')}</div>
          <h2>Payment received</h2>
          <p>Your booking is confirmed. The ticket or voucher and invoice are ready.</p>
          <div class="pay-done-actions"><a class="btn btn--primary" href="/ticket?ref=${booking.id}">View ticket / voucher ${icon('arrow')}</a><a class="btn btn--outline" href="/invoice?ref=${booking.id}">Invoice</a></div>
        </div>` : ''}

        ${awaiting ? `<div class="alert alert--warn">${icon('clock')} We’re verifying your payment reference. This usually takes under 30 minutes during desk hours. You’ll get a confirmation on WhatsApp.</div>` : ''}

        ${!isPaid && !canPayOnline ? `<div class="panel payment-panel">
          <div class="panel-head"><h2>Booking request saved</h2><p>Online payment is not open yet. The desk will contact you to confirm availability and share payment details.</p></div>
          <div class="amount-due"><span>Booking total</span><strong>${money(balance)}</strong></div>
          <a class="btn btn--whatsapp" href="${whatsappUrl(`Hi, please confirm booking ${booking.id}.`)}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp the desk</a>
        </div>` : ''}

        ${!isPaid && canPayOnline ? `<div class="panel payment-panel">
          <div class="panel-head"><h2>Pay securely</h2><p>Cards, UPI and netbanking are processed by ${config.payments.enabled ? gatewayLabel : 'our payment partner (preview mode)'}. We never store card details.</p></div>
          <div class="amount-due"><span>Amount due</span><strong>${money(balance)}</strong></div>
          <button class="btn btn--primary btn--large btn--wide" type="button" data-pay-start>${icon('lock')} Pay ${money(balance)} online</button>
          <p class="pay-fine">${config.payments.enabled ? `You’ll be redirected to ${gatewayLabel}’s secure checkout. UPI, cards, netbanking and wallets accepted.` : 'Preview mode: this simulates a successful payment so you can test the full flow. Add Cashfree or Razorpay keys in .env to accept real payments.'}</p>
          ${isDemo ? `<form method="post" action="/pay/demo" class="demo-pay-form"><input type="hidden" name="ref" value="${booking.id}"><button class="btn btn--outline btn--small" type="submit">Use preview payment instead</button></form>` : ''}
          <div class="pay-methods"><span>Visa</span><span>Mastercard</span><span>RuPay</span><span>UPI</span><span>Netbanking</span></div>
        </div>` : ''}

        ${!isPaid ? `<div class="panel">
          <div class="panel-head"><h2>Or pay by UPI / bank transfer</h2><p>Use the booking reference <strong>${esc(booking.id)}</strong> in the payment note.</p></div>
          ${config.bank.configured ? `<div class="bank-box">
            ${config.bank.upiId ? `<div class="bank-upi"><div><span>UPI ID</span><strong data-copy="${esc(config.bank.upiId)}">${esc(config.bank.upiId)}</strong></div><button class="btn btn--small btn--outline" type="button" data-copy-btn="${esc(config.bank.upiId)}">Copy</button><a class="btn btn--small btn--primary" href="${payPageUpi(booking, balance)}">Open UPI app</a></div>` : ''}
            ${config.bank.accountNumber ? `<dl class="bank-details"><div><dt>Account name</dt><dd>${esc(config.bank.accountName)}</dd></div><div><dt>Account number</dt><dd>${esc(config.bank.accountNumber)}</dd></div><div><dt>IFSC</dt><dd>${esc(config.bank.ifsc)}</dd></div><div><dt>Bank</dt><dd>${esc(config.bank.bankName)}${config.bank.branch ? ` · ${esc(config.bank.branch)}` : ''}</dd></div><div><dt>Amount</dt><dd>${money(balance)}</dd></div></dl>` : ''}
          </div>` : `<p class="muted">Bank and UPI details are shared by the desk on WhatsApp for this booking. <a href="${whatsappUrl(`Hi, please share payment details for booking ${booking.id}.`)}" target="_blank" rel="noopener">Request details</a>.</p>`}
          <form method="post" action="/pay/manual" class="manual-form">
            <input type="hidden" name="ref" value="${booking.id}">
            <div class="form-grid">
              <label class="field span4"><span>Payment method</span><select name="method"><option value="upi">UPI</option><option value="bank">Bank transfer</option></select></label>
              <label class="field span4"><span>UTR / reference number</span><input type="text" name="reference" placeholder="12-digit UTR" required></label>
              <label class="field span4"><span>Amount paid</span><input type="number" name="amount" value="${balance}" min="1" step="1" required></label>
            </div>
            <label class="field"><span>Note <em>optional</em></span><input type="text" name="note" placeholder="Paid from ..."></label>
            <button class="btn btn--outline" type="submit">I’ve paid — submit for verification</button>
            <p class="pay-fine">We’ll verify the reference against our account and confirm by WhatsApp. Never share your UPI PIN or OTP with anyone.</p>
          </form>
        </div>` : ''}

        <p class="payment-help">${icon('phone')} Trouble paying? Call <a href="tel:${esc(config.brand.phone.replace(/\s/g, ''))}">${esc(config.brand.phone)}</a> or <a href="${whatsappUrl(`Hi, I need help with payment for booking ${booking.id}.`)}" target="_blank" rel="noopener">WhatsApp us</a>.</p>
      </div>

      <aside class="booking-aside">
        ${summary}
        <div class="price-card">
          <h3>Payment summary</h3>
          <div class="price-row"><span>Booking total</span><span>${money(booking.total_amount)}</span></div>
          <div class="price-row"><span>Paid so far</span><span>${money(booking.amount_paid)}</span></div>
          <div class="price-total"><span>Amount due</span><strong>${money(balance)}</strong></div>
          <div class="ref-line"><span>Booking ref</span><strong>${esc(booking.id)}</strong></div>
        </div>
        <div class="assurance-card"><div><span>${icon('shield')}</span><p><strong>Your money is safe</strong><br>Payments are verified before ticketing.</p></div></div>
      </aside>
    </div>
  </section>
  ${provider === 'razorpay' && config.razorpay.enabled ? '<script src="https://checkout.razorpay.com/v1/checkout.js"></script>' : ''}
  ${provider === 'cashfree' && config.cashfree.enabled ? '<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>' : ''}
  <script>window.RS_PAY=${JSON.stringify({
    ref: booking.id,
    provider,
    demo: isDemo,
    amount: Math.round(balance * 100),
    keyId: config.razorpay.keyId || null,
    mode: config.payments.mode,
    name: config.brand.name,
    description: `${booking.service_type} booking ${booking.id}`,
    customer: { name: booking.customer_name, email: booking.email, contact: booking.phone },
  }).replace(/</g, '\\u003c')};</script>`;

  return layout({ title: isPaid ? 'Booking confirmed' : 'Payment', description: 'Complete your River & Sky Travels booking securely.', body, active: '', bodyClass: 'page-pay' });
}

function payPageUpi(booking, amount) {
  const { upiUri } = require('../lib/payments');
  return upiUri(booking, amount) || '#';
}

function ticketPage({ booking }) {
  const meta = booking.meta || {};
  const isFlight = booking.service_type === 'flight';
  const isHotel = booking.service_type === 'hotel';
  const isHoliday = booking.service_type === 'holiday';
  const offer = meta.offer;
  const hotel = meta.hotel;
  const pkg = meta.package;
  const passengers = meta.passengers || [];
  const paid = booking.payment_status === 'paid';

  const itinerary = isFlight && offer ? `
    <div class="ticket-itinerary">
      ${(offer.segments || [{
        from: offer.from, to: offer.to, depart: offer.depart, arrive: offer.arrive,
        durationMin: offer.durationMin, stops: offer.stops, flightNo: offer.flightNo,
      }]).map((seg) => `<div class="ticket-seg">
        <div class="seg-date"><span>${fmtDate(seg.depart, { short: true })}</span><small>${esc(seg.from)} → ${esc(seg.to)}</small></div>
        <div class="seg-times"><strong>${fmtTime(seg.depart)}</strong><span>${esc(seg.from)}</span><i>${duration(seg.durationMin)}</i><strong>${fmtTime(seg.arrive)}</strong><span>${esc(seg.to)}</span></div>
        <div class="seg-meta">${esc(offer.airline)} · ${esc(seg.flightNo || offer.flightNo)} · ${seg.stops ? '1 stop' : 'Non-stop'} · ${esc(offer.cabinLabel || 'Economy')}</div>
      </div>`).join('')}
    </div>` : '';

  const hotelBlock = isHotel && hotel ? `<div class="voucher-block"><div class="voucher-row"><span>Hotel</span><strong>${esc(hotel.name)}</strong></div><div class="voucher-row"><span>Area</span><strong>${esc(hotel.area)}</strong></div><div class="voucher-row"><span>Check-in</span><strong>${fmtDate(hotel.checkIn)} · from 2:00 pm</strong></div><div class="voucher-row"><span>Check-out</span><strong>${fmtDate(hotel.checkOut)} · until 11:00 am</strong></div><div class="voucher-row"><span>Room</span><strong>${esc(hotel.room)} · ${hotel.nights} nights</strong></div><div class="voucher-row"><span>Guests</span><strong>${hotel.guests} guests · ${hotel.rooms || 1} room${(hotel.rooms || 1) > 1 ? 's' : ''}</strong></div></div>` : '';
  const holidayBlock = isHoliday && pkg ? `<div class="voucher-block"><div class="voucher-row"><span>Package</span><strong>${esc(pkg.title)}</strong></div><div class="voucher-row"><span>Duration</span><strong>${pkg.nights} nights / ${pkg.days} days</strong></div><div class="voucher-row"><span>Travellers</span><strong>${booking.pax}</strong></div><div class="voucher-row"><span>Travel date</span><strong>${fmtDate(booking.travel_date)}</strong></div></div>` : '';

  const body = `
  <section class="ticket-hero">
    <div class="shell">
      <div class="ticket-hero-inner">
        <div class="ticket-check">${icon('check')}</div>
        <p class="eyebrow eyebrow--light"><span></span>${paid ? 'Booking confirmed' : 'Booking received'}</p>
        <h1>${paid ? 'You’re going.' : 'Almost there.'}</h1>
        <p>${paid ? 'Your booking is confirmed. Keep this page, and check your email for the invoice.' : 'We’re waiting for payment confirmation. This page will update once the desk verifies it.'}</p>
        <div class="ticket-ref"><span>Booking reference</span><strong>${esc(booking.id)}</strong>${booking.pnr ? `<span class="pnr">PNR <strong>${esc(booking.pnr)}</strong></span>` : booking.supplier_ref ? `<span class="pnr">Ref <strong>${esc(booking.supplier_ref)}</strong></span>` : ''}</div>
      </div>
    </div>
  </section>

  <section class="section section--tight">
    <div class="shell ticket-layout">
      <div class="ticket-main">
        <div class="ticket-card">
          <div class="ticket-card-head">
            <div><span class="ticket-brand">${esc(config.brand.name)}</span><h2>${isFlight ? 'E-ticket' : isHotel ? 'Stay voucher' : 'Holiday confirmation'}</h2></div>
            <div class="ticket-status">${statusPill(booking.status)}</div>
          </div>
          ${itinerary}
          ${hotelBlock}
          ${holidayBlock}
          <div class="ticket-passengers">
            <h3>${isHotel ? 'Guests' : 'Travellers'}</h3>
            <table><thead><tr><th>#</th><th>Name</th><th>Type</th></tr></thead><tbody>
              ${(passengers.length ? passengers : [{ name: booking.customer_name, type: 'Lead' }]).map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.name)}</td><td>${esc(p.type || 'Adult')}</td></tr>`).join('')}
            </tbody></table>
          </div>
          <div class="ticket-foot">
            <p>${isFlight ? 'Carry a government photo ID matching the passenger name. Report at least 2 hours before departure for domestic and 3 hours for international flights.' : isHotel ? 'Present this voucher and a photo ID at check-in. The hotel may ask for a security deposit.' : 'Your day-by-day itinerary and hotel vouchers will be emailed by the desk.'}</p>
          </div>
        </div>

        <div class="ticket-actions">
          <button class="btn btn--outline" type="button" onclick="window.print()">${icon('print')} Print</button>
          <a class="btn btn--outline" href="/invoice?ref=${booking.id}">${icon('doc')} Invoice</a>
          <a class="btn btn--outline" href="/manage?ref=${booking.id}&contact=${encodeURIComponent(booking.phone)}">Manage booking</a>
          <a class="btn btn--whatsapp" href="${whatsappUrl(`Hi, I need help with booking ${booking.id}.`)}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a>
        </div>
      </div>

      <aside class="ticket-aside">
        <div class="price-card">
          <h3>Payment</h3>
          <div class="price-row"><span>Total</span><span>${money(booking.total_amount)}</span></div>
          <div class="price-row"><span>Paid</span><span>${money(booking.amount_paid)}</span></div>
          <div class="price-total"><span>Balance</span><strong>${money(booking.balance)}</strong></div>
          ${booking.balance > 0 ? `<a class="btn btn--primary btn--wide" href="/pay?ref=${booking.id}">Pay balance ${money(booking.balance)}</a>` : ''}
        </div>
        <div class="assurance-card"><div><span>${icon('phone')}</span><p><strong>On-trip support</strong><br><a href="${whatsappUrl(`Hi, I need support for booking ${booking.id}.`)}" target="_blank" rel="noopener">WhatsApp the desk</a></p></div></div>
      </aside>
    </div>
  </section>`;

  return layout({ title: `Booking ${booking.id}`, description: 'Your River & Sky Travels confirmation.', body, active: '', bodyClass: 'page-ticket' });
}

function invoicePage({ booking }) {
  const meta = booking.meta || {};
  const lines = [];
  if (booking.service_type === 'flight' && meta.offer) {
    lines.push({ label: `Airfare — ${meta.offer.fromCity} to ${meta.offer.toCity} (${meta.offer.airline})`, qty: `${booking.pax} traveller${booking.pax > 1 ? 's' : ''}`, amount: booking.base_amount });
  } else if (booking.service_type === 'hotel' && meta.hotel) {
    lines.push({ label: `Accommodation — ${meta.hotel.name}`, qty: `${meta.hotel.nights} nights`, amount: booking.base_amount });
  } else if (booking.service_type === 'holiday' && meta.package) {
    lines.push({ label: `Holiday package — ${meta.package.title}`, qty: `${booking.pax} traveller${booking.pax > 1 ? 's' : ''}`, amount: booking.base_amount });
  } else {
    lines.push({ label: booking.destination || 'Travel services', qty: '', amount: booking.base_amount });
  }
  if (booking.tax_amount) lines.push({ label: 'Taxes', qty: '', amount: booking.tax_amount });
  if (booking.fee_amount) lines.push({ label: 'Booking fee', qty: '', amount: booking.fee_amount });
  const body = `
  <section class="invoice-page">
    <div class="shell">
      <div class="invoice-actions"><a class="text-link" href="/ticket?ref=${booking.id}">${icon('arrow')} Back to booking</a><button class="btn btn--outline btn--small" type="button" onclick="window.print()">${icon('print')} Print invoice</button></div>
      <article class="invoice">
        <header class="invoice-head">
          <div class="invoice-brand">${logoInline()}<div><h1>${esc(config.brand.name)}</h1><p>${esc(config.brand.legalName)} · ${esc(config.brand.city)}, India</p></div></div>
          <div class="invoice-meta"><h2>Invoice</h2><p><span>Invoice no.</span><strong>${esc(booking.id)}</strong></p><p><span>Date</span><strong>${fmtDate(booking.created_at)}</strong></p><p><span>Status</span><strong>${booking.payment_status === 'paid' ? 'Paid' : 'Part paid'}</strong></p></div>
        </header>
        <div class="invoice-parties">
          <div><h3>Billed to</h3><p><strong>${esc(booking.customer_name)}</strong><br>${esc(booking.email)}<br>${esc(booking.phone)}${booking.city ? `<br>${esc(booking.city)}` : ''}</p>${meta.gst?.gstin ? `<p>GSTIN: ${esc(meta.gst.gstin)}</p>` : ''}</div>
          <div><h3>Booking</h3><p>${esc(booking.destination || booking.service_type)}<br>Travel date: ${fmtDate(booking.travel_date)}<br>Ref: ${esc(booking.id)}${booking.pnr ? `<br>PNR: ${esc(booking.pnr)}` : ''}</p></div>
        </div>
        <table class="invoice-table"><thead><tr><th>Description</th><th>Details</th><th class="right">Amount</th></tr></thead><tbody>
          ${lines.map((line) => `<tr><td>${esc(line.label)}</td><td>${esc(line.qty)}</td><td class="right">${money(line.amount)}</td></tr>`).join('')}
        </tbody></table>
        <div class="invoice-totals">
          <div><span>Subtotal</span><span>${money(booking.base_amount)}</span></div>
          ${booking.tax_amount ? `<div><span>Taxes</span><span>${money(booking.tax_amount)}</span></div>` : ''}
          ${booking.fee_amount ? `<div><span>Booking fee</span><span>${money(booking.fee_amount)}</span></div>` : ''}
          <div class="grand"><span>Total</span><strong>${money(booking.total_amount)}</strong></div>
          <div><span>Paid</span><span>${money(booking.amount_paid)}</span></div>
          <div class="grand"><span>Balance due</span><strong>${money(booking.balance)}</strong></div>
        </div>
        <footer class="invoice-foot">
          <p><strong>Payment</strong> · ${booking.balance > 0 ? `Balance payable via the booking page: ${config.siteUrl}/pay?ref=${booking.id}` : 'Paid in full. Thank you.'}</p>
          ${config.tax.gstin ? `<p><strong>GSTIN</strong> ${esc(config.tax.gstin)}</p>` : ''}
          <p class="invoice-terms">This is a computer-generated invoice. Airline/hotel cancellation rules apply. Service fees are non-refundable once documents are issued. For questions, write to ${esc(config.brand.email)}.</p>
        </footer>
      </article>
    </div>
  </section>`;
  return layout({ title: `Invoice ${booking.id}`, description: 'Invoice', body, active: '', bodyClass: 'page-invoice' });
}

function logoInline() {
  const { logoMark } = require('../lib/ui');
  return `<span class="invoice-logo">${logoMark()}</span>`;
}

function managePage({ query = {}, results = [], error = '', searched = false }) {
  const rows = results
    .map((booking) => `<a class="manage-row" href="/ticket?ref=${booking.id}">
      <div><span class="manage-ref">${esc(booking.id)}</span><strong>${esc(booking.destination || booking.service_type)}</strong><small>${fmtDate(booking.travel_date)} · ${booking.pax} traveller${booking.pax > 1 ? 's' : ''}</small></div>
      <div class="manage-status">${statusPill(booking.status)}<span>${booking.balance > 0 ? `${money(booking.balance)} due` : 'Paid in full'}</span></div>
      <span class="arrow">${icon('arrow')}</span>
    </a>`)
    .join('');
  const body = `
  <section class="page-head page-head--compact">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Manage booking' }])}
      <div class="manage-head">
        <div><p class="eyebrow"><span></span>Your trip, in one place</p><h1>Manage your <em>booking.</em></h1><p class="results-sub">Look up your booking with the reference and the email or mobile used at booking.</p></div>
        <div class="manage-card">
          <form method="get" action="/manage" class="manage-form">
            <label class="field"><span>Booking reference</span><input type="text" name="ref" value="${esc(query.ref || '')}" placeholder="RS..." required></label>
            <label class="field"><span>Email or mobile</span><input type="text" name="contact" value="${esc(query.contact || '')}" placeholder="you@example.com or 98..." required></label>
            <button class="btn btn--primary btn--wide" type="submit">Find my booking</button>
          </form>
          <p class="manage-help">Can’t find it? <a href="${whatsappUrl('Hi, I need help finding my booking.')}" target="_blank" rel="noopener">WhatsApp the desk</a> with your name and travel date.</p>
        </div>
      </div>
    </div>
  </section>
  <section class="section section--tight">
    <div class="shell manage-results">
      ${error ? `<div class="alert alert--error">${icon('close')} ${esc(error)}</div>` : ''}
      ${searched && !error ? (rows ? `<h2 class="manage-results-title">${results.length} booking${results.length > 1 ? 's' : ''} found</h2>${rows}` : `<p class="muted center">No booking matched those details. Check the reference, or try the other contact.</p>`) : ''}
      ${!searched ? `<div class="manage-info-grid">
        <div>${icon('doc')}<h3>Ticket &amp; voucher</h3><p>View, print or re-send your confirmation any time.</p></div>
        <div>${icon('card')}<h3>Pay a balance</h3><p>Clear a part payment or deposit securely online.</p></div>
        <div>${icon('phone')}<h3>Change something</h3><p>Dates, names and add-ons are handled by the desk.</p></div>
      </div>` : ''}
    </div>
  </section>`;
  return layout({ title: 'Manage booking', description: 'Look up your River & Sky Travels booking, pay a balance or download your ticket.', body, active: '', bodyClass: 'page-manage' });
}

function assistedPage({ prefill = {}, sent = false, enquiry = '' }) {
  const intro = enquiry
    ? { eyebrow: enquiry === 'flight' ? 'Flight enquiry' : 'Hotel enquiry', title: enquiry === 'flight' ? 'Tell us the route. <em>We’ll find the fare.</em>' : 'Tell us the dates. <em>We’ll find the stay.</em>', copy: 'Send your trip details. Our desk checks live availability and replies with a confirmed price. Nothing is booked or charged until you agree.' }
    : { eyebrow: 'MakeMyTrip &amp; consolidator desk', title: 'Let the desk <em>book it for you.</em>', copy: 'Found a fare on MakeMyTrip, an airline site or a consolidator? Send us the details. We verify it, book it through our partner desk and send you a secure payment link — with one invoice from River &amp; Sky.' };
  const body = `
  <section class="page-head">
    <div class="shell">
      ${breadcrumbs([{ href: '/', label: 'Home' }, { label: 'Assisted booking' }])}
      <div class="assisted-layout">
        <div>
          <p class="eyebrow"><span></span>${intro.eyebrow}</p>
          <h1>${intro.title}</h1>
          <p class="section-copy">${intro.copy}</p>
          <ul class="highlight-list assisted-list">
            ${enquiry ? '' : `<li>${icon('check')} MakeMyTrip, airline and consolidator fares</li>`}
            <li>${icon('check')} Human verification before any charge</li>
            <li>${icon('check')} Payment link, UPI or bank transfer</li>
            <li>${icon('check')} Ticket + GST invoice from one desk</li>
          </ul>
          ${sent ? `<div class="alert alert--success">${icon('check')} Request received. We’ll check the fare and reply on WhatsApp within desk hours.</div>` : ''}
        </div>
        <div class="manage-card assisted-card">
          ${sent ? `<div class="pay-done-icon">${icon('check')}</div><h2>Request received</h2><p>We’ll verify availability and send a payment link. Booking reference will be shared on WhatsApp.</p><a class="btn btn--primary btn--wide" href="/">Back to home</a>` : `<form method="post" action="/assisted" class="manage-form">
            <label class="field"><span>What are we booking?</span><select name="service"><option ${prefill.service === 'Flight' ? 'selected' : ''}>Flight</option><option ${prefill.service === 'Hotel' ? 'selected' : ''}>Hotel</option><option ${prefill.service === 'Holiday' ? 'selected' : ''}>Holiday</option></select></label>
            <label class="field"><span>Route / destination</span><input type="text" name="route" value="${esc(prefill.route || '')}" placeholder="BOM → DXB, or Bali" required></label>
            <div class="form-grid">
              <label class="field span6"><span>Travel date</span><input type="date" name="travel_date" value="${esc(prefill.travel_date || '')}" required></label>
              <label class="field span6"><span>Travellers</span><input type="number" name="pax" min="1" max="20" value="${esc(prefill.pax || 2)}" required></label>
            </div>
            <label class="field"><span>Fare / price you found <em>optional</em></span><input type="text" name="budget" placeholder="₹64,500 per person on MakeMyTrip" value="${esc(prefill.budget || '')}"></label>
            <label class="field"><span>Your name</span><input type="text" name="name" required></label>
            <div class="form-grid">
              <label class="field span6"><span>Mobile</span><input type="tel" name="phone" required></label>
              <label class="field span6"><span>Email</span><input type="email" name="email" required></label>
            </div>
            <label class="field"><span>Anything else?</span><textarea name="message" rows="2" placeholder="Flight numbers, hotel name, link to the fare...">${esc(prefill.message || '')}</textarea></label>
            <button class="btn btn--primary btn--wide" type="submit">Request this booking ${icon('arrow')}</button>
            <p class="pay-fine">No payment now. We confirm availability and price first — you pay only after we send the verified amount.</p>
          </form>`}
        </div>
      </div>
    </div>
  </section>`;
  return layout({ title: enquiry === 'flight' ? 'Flight enquiry' : enquiry === 'hotel' ? 'Hotel enquiry' : 'Assisted booking', description: enquiry ? 'Send your trip details and the River & Sky desk will confirm availability and price.' : 'Request a MakeMyTrip or consolidator fare through the River & Sky desk.', body, active: enquiry === 'hotel' ? 'hotels' : 'flights', bodyClass: 'page-assisted' });
}

module.exports = { bookingPage, payPage, ticketPage, invoicePage, managePage, assistedPage, steps };
