'use strict';

const config = require('../config');
const { esc, money, fmtDate, fmtDateTime, timeAgo, initials } = require('../lib/util');
const { icon, logoMark, statusPill } = require('../lib/ui');

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', key: 'dashboard', icon: 'spark' },
  { href: '/admin/bookings', label: 'Bookings', key: 'bookings', icon: 'doc' },
  { href: '/admin/payments', label: 'Payments', key: 'payments', icon: 'card' },
  { href: '/admin/emails', label: 'Ticket inbox', key: 'emails', icon: 'mail' },
  { href: '/admin/inquiries', label: 'Enquiries', key: 'inquiries', icon: 'users' },
];

function adminLayout({ title, body, active = 'dashboard', actions = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(config.brand.name)} Ops</title>
<meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..600&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css?v=7">
</head>
<body class="admin-body">
<div class="admin-shell">
  <aside class="admin-side">
    <a class="admin-brand" href="/admin">${logoMark()}<div><strong>River &amp; Sky</strong><span>Operations desk</span></div></a>
    <nav class="admin-nav">
      ${ADMIN_NAV.map((item) => `<a href="${item.href}" class="${item.key === active ? 'is-active' : ''}">${icon(item.icon)} ${item.label}</a>`).join('')}
    </nav>
    <div class="admin-side-foot">
      <a href="/" target="_blank">${icon('arrowUpRight')} View website</a>
      <form method="post" action="/admin/logout"><button type="submit">Sign out</button></form>
      <p>Sample data ${config.sampleMode ? 'on' : 'off'} · ${config.payments.enabled ? `${config.payments.label} live` : 'no gateway'}</p>
    </div>
  </aside>
  <main class="admin-main">
    <header class="admin-top">
      <div><p class="admin-kicker">Operations</p><h1>${esc(title)}</h1></div>
      <div class="admin-top-actions">${actions}<a class="btn btn--outline btn--small" href="/api/admin/export.csv">${icon('doc')} Export CSV</a></div>
    </header>
    ${body}
  </main>
</div>
<script src="/assets/app.js?v=7" defer></script>
</body>
</html>`;
}

function adminLoginPage({ error = '' } = {}) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ops login · ${esc(config.brand.name)}</title>
<meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..600&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css?v=7">
</head><body class="admin-login-body">
<div class="admin-login">
  <div class="admin-login-brand">${logoMark()}<div><strong style="color:#fff">River &amp; Sky</strong><span>Operations desk</span></div></div>
  <h1>Sign in</h1>
  <p>Bookings, payments and the ticket inbox for the R &amp; S Travels desk.</p>
  ${error ? `<div class="alert alert--error">${icon('close')} ${esc(error)}</div>` : ''}
  <form method="post" action="/admin/login">
    <label class="field"><span>Admin password</span><input type="password" name="password" required autofocus autocomplete="current-password"></label>
    <button class="btn btn--primary btn--wide" type="submit">Enter ops desk ${icon('arrow')}</button>
  </form>
  <a class="text-link" href="/">${icon('arrow')} Back to website</a>
</div>
</body></html>`;
}

function kpi(label, value, note = '', tone = '') {
  return `<div class="kpi ${tone}"><span>${esc(label)}</span><strong>${value}</strong><small>${esc(note)}</small></div>`;
}

function adminDashboard({ stats, recent, pendingPayments, inquiries, emails }) {
  const body = `
  <section class="kpi-grid">
    ${kpi('Collected this month', money(stats.month_collected), `${stats.month_billed ? `${Math.round((stats.month_collected / stats.month_billed) * 100)}% of billed` : 'No bookings yet'}`, 'kpi--accent')}
    ${kpi('Payments pending', money(stats.pending.amount), `${stats.pending.count} bookings awaiting payment`, 'kpi--warn')}
    ${kpi('Commission earned', money(stats.commission), `${stats.confirmed.count} confirmed bookings`)}
    ${kpi('Needs attention', String(stats.unverified.count + stats.emails.count + stats.inquiries.count), `${stats.unverified.count} payments · ${stats.emails.count} emails · ${stats.inquiries.count} enquiries`, 'kpi--dark')}
  </section>

  <section class="admin-grid">
    <div class="admin-panel admin-panel--wide">
      <div class="admin-panel-head"><h2>Recent bookings</h2><a href="/admin/bookings" class="text-link">All bookings ${icon('arrow')}</a></div>
      <table class="admin-table">
        <thead><tr><th>Ref</th><th>Customer</th><th>Trip</th><th>Travel</th><th>Total</th><th>Status</th><th></th></tr></thead>
        <tbody>${recent.map((b) => `<tr>
          <td><a class="mono" href="/admin/bookings/${b.id}">${esc(b.id)}</a></td>
          <td><strong>${esc(b.customer_name)}</strong><small>${esc(b.phone)}</small></td>
          <td>${esc(b.destination || b.service_type)}<small>${esc(b.service_type)}</small></td>
          <td>${fmtDate(b.travel_date)}</td>
          <td>${money(b.total_amount)}<small>${b.balance > 0 ? `${money(b.balance)} due` : 'paid'}</small></td>
          <td>${statusPill(b.status)}</td>
          <td><a class="table-link" href="/admin/bookings/${b.id}">Open</a></td>
        </tr>`).join('') || '<tr><td colspan="7" class="muted">No bookings yet.</td></tr>'}</tbody>
      </table>
    </div>

    <div class="admin-panel">
      <div class="admin-panel-head"><h2>Payment verification</h2><a href="/admin/payments" class="text-link">All ${icon('arrow')}</a></div>
      ${pendingPayments.length ? pendingPayments.map((p) => `<div class="queue-row"><div><strong>${esc(p.booking_id)}</strong><span>${esc(p.method || p.provider)} · ${esc(p.provider_ref || 'no ref')}</span></div><div class="queue-amount">${money(p.amount)}</div><div class="queue-actions"><form method="post" action="/admin/payment/${p.id}/verify"><button class="btn btn--tiny btn--primary" type="submit">Verify</button></form><form method="post" action="/admin/payment/${p.id}/reject"><button class="btn btn--tiny btn--outline" type="submit">Reject</button></form></div></div>`).join('') : '<p class="muted">No payments waiting for verification.</p>'}
    </div>

    <div class="admin-panel">
      <div class="admin-panel-head"><h2>Ticket inbox</h2><a href="/admin/emails" class="text-link">Open ${icon('arrow')}</a></div>
      ${emails.slice(0, 5).map((email) => `<a class="inbox-row" href="/admin/emails"><div><strong>${esc(email.subject || '(no subject)')}</strong><span>${esc(email.from_addr)} · ${timeAgo(email.received_at)}</span></div>${statusPill(email.status)}</a>`).join('') || '<p class="muted">Connect Gmail to start pulling ticket emails.</p>'}
    </div>

    <div class="admin-panel">
      <div class="admin-panel-head"><h2>New enquiries</h2><a href="/admin/inquiries" class="text-link">All ${icon('arrow')}</a></div>
      ${inquiries.slice(0, 4).map((i) => `<div class="inquiry-row"><div><strong>${esc(i.name)}</strong><span>${esc(i.destination || i.service)} · ${esc(i.phone)}</span></div><small>${timeAgo(i.created_at)}</small></div>`).join('') || '<p class="muted">No new enquiries.</p>'}
    </div>
  </section>

  <section class="admin-panel admin-guide">
    <div class="admin-panel-head"><h2>Set-up checklist</h2><span class="pill pill--warn">Before going live</span></div>
    <div class="checklist">
      <div class="${config.payments.enabled ? 'is-done' : ''}">${icon(config.payments.enabled ? 'check' : 'clock')} <div><strong>${config.payments.enabled ? `${config.payments.label} connected` : 'Payment gateway'}</strong><span>${config.payments.enabled ? `Live checkout available via ${config.payments.label}.` : 'Add CASHFREE_APP_ID / CASHFREE_SECRET_KEY (recommended) or Razorpay keys to .env.'}</span></div></div>
      <div class="${config.bank.configured ? 'is-done' : ''}">${icon(config.bank.configured ? 'check' : 'clock')} <div><strong>UPI / bank details</strong><span>${config.bank.configured ? 'Shown on the payment page.' : 'Add UPI_ID and bank fields to .env.'}</span></div></div>
      <div class="${config.tax.gstin ? 'is-done' : ''}">${icon(config.tax.gstin ? 'check' : 'clock')} <div><strong>GST invoice</strong><span>${config.tax.gstin ? 'GSTIN is printed on invoices.' : 'Add GSTIN when registered; confirm rates with your CA.'}</span></div></div>
      <div class="${config.ingest.secret !== 'change-this-ingest-secret' ? 'is-done' : ''}">${icon('mail')} <div><strong>Ticket inbox</strong><span>Set INGEST_SECRET and connect both partner Gmail accounts.</span></div></div>
    </div>
  </section>`;
  return adminLayout({ title: 'Overview', body, active: 'dashboard' });
}

function adminBookingsPage({ bookings, query }) {
  const statuses = ['all', 'pending_payment', 'part_paid', 'confirmed', 'cancelled'];
  const body = `
  <section class="admin-panel">
    <form method="get" action="/admin/bookings" class="admin-filters">
      <input type="search" name="q" value="${esc(query.q || '')}" placeholder="Search ref, name, phone, PNR">
      <select name="status">${statuses.map((s) => `<option value="${s}" ${query.status === s ? 'selected' : ''}>${s === 'all' ? 'All statuses' : s.replace(/_/g, ' ')}</option>`).join('')}</select>
      <button class="btn btn--small btn--primary" type="submit">Filter</button>
      <span class="muted">${bookings.length} shown</span>
    </form>
    <table class="admin-table admin-table--full">
      <thead><tr><th>Ref</th><th>Created</th><th>Customer</th><th>Service</th><th>Travel</th><th>Total</th><th>Paid</th><th>Status</th><th></th></tr></thead>
      <tbody>${bookings.map((b) => `<tr>
        <td><a class="mono" href="/admin/bookings/${b.id}">${esc(b.id)}</a></td>
        <td>${fmtDate(b.created_at)}<small>${esc(b.source)}</small></td>
        <td><strong>${esc(b.customer_name)}</strong><small>${esc(b.phone)}</small></td>
        <td>${esc(b.service_type)}<small>${esc(b.destination || '')}</small></td>
        <td>${fmtDate(b.travel_date)}</td>
        <td>${money(b.total_amount)}</td>
        <td>${money(b.amount_paid)}${b.balance > 0 ? `<small>${money(b.balance)} due</small>` : ''}</td>
        <td>${statusPill(b.status)}</td>
        <td><a class="table-link" href="/admin/bookings/${b.id}">Open</a></td>
      </tr>`).join('') || '<tr><td colspan="9" class="muted">No bookings match.</td></tr>'}</tbody>
    </table>
  </section>`;
  return adminLayout({ title: 'Bookings', body, active: 'bookings' });
}

function adminBookingPage({ booking, payments, events }) {
  const meta = booking.meta || {};
  const passengers = meta.passengers || [];
  const body = `
  <div class="admin-detail-head">
    <div><a class="text-link" href="/admin/bookings">${icon('arrow')} All bookings</a><h2>${esc(booking.id)} ${statusPill(booking.status)}</h2><p>${esc(booking.customer_name)} · ${esc(booking.phone)} · ${esc(booking.email)}</p></div>
    <div class="admin-detail-actions">
      <a class="btn btn--outline btn--small" href="/ticket?ref=${booking.id}" target="_blank">${icon('doc')} Customer view</a>
      <a class="btn btn--outline btn--small" href="/invoice?ref=${booking.id}" target="_blank">Invoice</a>
      <a class="btn btn--outline btn--small" href="${waLink(booking)}" target="_blank">${icon('whatsapp')} WhatsApp</a>
    </div>
  </div>

  <section class="admin-grid">
    <div class="admin-panel admin-panel--wide">
      <div class="admin-panel-head"><h2>Booking</h2><span>${esc(booking.service_type)} · ${esc(booking.source)} · ${esc(booking.collection_route)}</span></div>
      <dl class="detail-grid">
        <div><dt>Trip</dt><dd>${esc(booking.destination || '—')}</dd></div>
        <div><dt>Travel date</dt><dd>${fmtDate(booking.travel_date)}</dd></div>
        <div><dt>Return</dt><dd>${fmtDate(booking.return_date)}</dd></div>
        <div><dt>Pax</dt><dd>${booking.pax}</dd></div>
        <div><dt>Supplier</dt><dd>${esc(booking.supplier || '—')}</dd></div>
        <div><dt>Supplier ref / PNR</dt><dd class="mono">${esc(booking.supplier_ref || booking.pnr || '—')}</dd></div>
        <div><dt>Total</dt><dd>${money(booking.total_amount)}</dd></div>
        <div><dt>Paid</dt><dd>${money(booking.amount_paid)}</dd></div>
        <div><dt>Balance</dt><dd>${money(booking.balance)}</dd></div>
        <div><dt>Cost</dt><dd>${money(booking.cost_amount)}</dd></div>
        <div><dt>Commission</dt><dd>${money(booking.commission_amount)}</dd></div>
        <div><dt>Due date</dt><dd>${fmtDate(booking.due_date)}</dd></div>
      </dl>
      ${meta.offer ? `<div class="admin-sub"><h3>Flight</h3><p>${esc(meta.offer.airline)} ${esc(meta.offer.flightNo)} · ${esc(meta.offer.from)} → ${esc(meta.offer.to)} · ${fmtDate(meta.offer.depart)} ${esc(meta.offer.departTime)} · ${esc(meta.offer.fareName || (meta.fare && meta.fare.name) || '')}</p></div>` : ''}
      ${meta.hotel ? `<div class="admin-sub"><h3>Hotel</h3><p>${esc(meta.hotel.name)} · ${esc(meta.hotel.area)} · ${fmtDate(meta.hotel.checkIn)} to ${fmtDate(meta.hotel.checkOut)} · ${esc(meta.hotel.room || '')}</p></div>` : ''}
      ${meta.package ? `<div class="admin-sub"><h3>Package</h3><p>${esc(meta.package.title)} · ${meta.package.nights || ''} nights</p></div>` : ''}
      ${passengers.length ? `<div class="admin-sub"><h3>Travellers</h3><p>${passengers.map((p) => `${esc(p.name)} (${esc(p.type || 'Adult')})`).join(', ')}</p></div>` : ''}
      ${booking.notes ? `<div class="admin-sub"><h3>Notes</h3><p>${esc(booking.notes)}</p></div>` : ''}
    </div>

    <div class="admin-panel">
      <div class="admin-panel-head"><h2>Collect payment</h2></div>
      <div class="amount-due amount-due--small"><span>Balance due</span><strong>${money(booking.balance)}</strong></div>
      ${booking.balance > 0 ? `<form method="post" action="/admin/booking/${booking.id}/mark-paid" class="admin-stack"><label class="field"><span>Method</span><select name="method"><option value="bank">Bank transfer</option><option value="upi">UPI</option><option value="cash">Cash</option><option value="razorpay">Gateway (manual)</option></select></label><label class="field"><span>Reference</span><input type="text" name="reference" placeholder="UTR / receipt no."></label><button class="btn btn--primary btn--small" type="submit">${icon('check')} Mark balance received</button></form>` : `<p class="muted">Paid in full.</p>`}
      <hr>
      <form method="post" action="/admin/booking/${booking.id}/link" class="admin-stack"><button class="btn btn--outline btn--small" type="submit">${icon('card')} Generate payment link</button><p class="fine">${config.payments.enabled ? `Creates a ${config.payments.label} checkout link and logs it.` : 'Online payments are off; this logs a link to the booking page.'} Share on WhatsApp or email.</p></form>
      <form method="post" action="/admin/booking/${booking.id}/status" class="admin-stack"><label class="field"><span>Update status</span><select name="status"><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="pending_payment">Pending payment</option></select></label><button class="btn btn--outline btn--small" type="submit">Save status</button></form>
    </div>

    <div class="admin-panel admin-panel--wide">
      <div class="admin-panel-head"><h2>Payments</h2><span>${payments.length} attempts</span></div>
      <table class="admin-table"><thead><tr><th>When</th><th>Provider</th><th>Reference</th><th>Amount</th><th>Status</th><th></th></tr></thead>
      <tbody>${payments.map((p) => `<tr><td>${fmtDateTime(p.created_at)}</td><td>${esc(p.provider)}${p.method ? `<small>${esc(p.method)}</small>` : ''}</td><td class="mono">${esc(p.provider_ref || '—')}</td><td>${money(p.amount)}</td><td>${statusPill(p.status)}</td><td>${p.status === 'verification_pending' ? `<form method="post" action="/admin/payment/${p.id}/verify"><button class="btn btn--tiny btn--primary">Verify</button></form>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No payments.</td></tr>'}</tbody></table>
    </div>

    <div class="admin-panel">
      <div class="admin-panel-head"><h2>Activity</h2></div>
      <ol class="timeline">${events.map((e) => `<li><strong>${esc(e.type)}</strong><span>${esc(e.message || '')}</span><small>${fmtDateTime(e.created_at)}</small></li>`).join('') || '<li class="muted">No activity.</li>'}</ol>
    </div>
  </section>`;
  return adminLayout({ title: `Booking ${booking.id}`, body, active: 'bookings' });
}

function adminPaymentsPage({ payments }) {
  const body = `<section class="admin-panel">
    <div class="admin-panel-head"><h2>Recent payment attempts</h2><span>${payments.length} records</span></div>
    <table class="admin-table admin-table--full"><thead><tr><th>When</th><th>Booking</th><th>Provider</th><th>Reference</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>${payments.map((p) => `<tr><td>${fmtDateTime(p.created_at)}</td><td><a class="mono" href="/admin/bookings/${p.booking_id}">${esc(p.booking_id)}</a></td><td>${esc(p.provider)}<small>${esc(p.method || '')}</small></td><td class="mono">${esc(p.provider_ref || '—')}</td><td>${money(p.amount)}</td><td>${statusPill(p.status)}</td><td>${p.status === 'verification_pending' ? `<div class="row-actions"><form method="post" action="/admin/payment/${p.id}/verify"><button class="btn btn--tiny btn--primary">Verify</button></form><form method="post" action="/admin/payment/${p.id}/reject"><button class="btn btn--tiny btn--outline">Reject</button></form></div>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No payment records.</td></tr>'}</tbody></table>
  </section>`;
  return adminLayout({ title: 'Payments', body, active: 'payments' });
}

function adminEmailsPage({ emails }) {
  const body = `<section class="admin-panel">
    <div class="admin-panel-head"><h2>Ticket inbox</h2><span>${emails.length} recent emails</span></div>
    <p class="admin-note">Both partners’ Gmail accounts post here through the Apps Script forwarder or the python sync tool. Parsed emails can be converted to a booking draft, then completed by the desk.</p>
    <div class="email-list">${emails.map((email) => `<div class="email-card">
      <div class="email-head"><div><strong>${esc(email.subject || '(no subject)')}</strong><span>${esc(email.from_addr)} · ${fmtDateTime(email.received_at)} · ${esc(email.account || '')}</span></div>${statusPill(email.status)}</div>
      <p class="email-snippet">${esc(email.snippet || '')}</p>
      <div class="email-parsed">${Object.entries(email.parsed || {}).filter(([, v]) => v).map(([k, v]) => `<span><em>${esc(k)}</em> ${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</span>`).join('') || '<span class="muted">Nothing parsed yet.</span>'}</div>
      <div class="email-actions">
        ${email.booking_id ? `<a class="btn btn--tiny btn--outline" href="/admin/bookings/${email.booking_id}">Open booking ${esc(email.booking_id)}</a>` : `<form method="post" action="/admin/emails/${email.id}/convert"><button class="btn btn--tiny btn--primary">Create booking draft</button></form>`}
        <form method="post" action="/admin/emails/${email.id}/ignore"><button class="btn btn--tiny btn--outline">Ignore</button></form>
      </div>
    </div>`).join('') || '<p class="muted">No emails received yet. Configure the Gmail sync to fill this queue.</p>'}</div>
  </section>`;
  return adminLayout({ title: 'Ticket inbox', body, active: 'emails' });
}

function adminInquiriesPage({ inquiries }) {
  const body = `<section class="admin-panel">
    <div class="admin-panel-head"><h2>Website &amp; WhatsApp enquiries</h2><span>${inquiries.length} recent</span></div>
    <table class="admin-table admin-table--full"><thead><tr><th>When</th><th>Name</th><th>Contact</th><th>Looking for</th><th>Dates</th><th>Source</th><th></th></tr></thead>
    <tbody>${inquiries.map((i) => `<tr><td>${fmtDateTime(i.created_at)}</td><td><strong>${esc(i.name)}</strong></td><td>${esc(i.phone)}<small>${esc(i.email || '')}</small></td><td>${esc(i.service)}<small>${esc(i.destination || '')}</small>${i.message ? `<small>${esc(i.message)}</small>` : ''}${i.budget ? `<small>Budget: ${esc(i.budget)}</small>` : ''}</td><td>${esc(i.travel_dates || '—')}</td><td>${esc(i.source)}${statusPill(i.status)}</td><td><a class="table-link" href="https://wa.me/${esc(String(i.phone).replace(/\D/g, ''))}" target="_blank">WhatsApp</a></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No enquiries yet.</td></tr>'}</tbody></table>
  </section>`;
  return adminLayout({ title: 'Enquiries', body, active: 'inquiries' });
}

function waLink(booking) {
  const phone = String(booking.phone || '').replace(/\D/g, '');
  return `https://wa.me/${phone.startsWith('91') ? phone : `91${phone}`}?text=${encodeURIComponent(`Hi ${booking.customer_name}, this is River & Sky Travels about booking ${booking.id}.`)}`;
}

module.exports = {
  adminLoginPage,
  adminDashboard,
  adminBookingsPage,
  adminBookingPage,
  adminPaymentsPage,
  adminEmailsPage,
  adminInquiriesPage,
};
