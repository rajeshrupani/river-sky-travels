'use strict';

const { PACKAGES, PACKAGE_BY_SLUG, DESTINATIONS } = require('./catalog');

function listPackages({ dest, theme, maxNights } = {}) {
  let list = [...PACKAGES];
  if (dest) {
    const code = String(dest).toUpperCase();
    list = list.filter((p) => p.code === code || p.title.toLowerCase().includes(String(dest).toLowerCase()));
  }
  if (theme && theme !== 'all') list = list.filter((p) => p.theme.toLowerCase() === String(theme).toLowerCase());
  if (maxNights) list = list.filter((p) => p.nights <= Number(maxNights));
  return list;
}

function getPackage(slug) {
  return PACKAGE_BY_SLUG[slug] || null;
}

function computeHolidayTotals(pkg, pax = 2) {
  const travellers = Math.max(1, Number(pax) || 1);
  const subtotal = pkg.price * travellers;
  return {
    pax: travellers,
    perPerson: pkg.price,
    subtotal,
    taxes: 0,
    discount: 0,
    total: subtotal,
    base_amount: subtotal,
    tax_amount: 0,
    fee_amount: 0,
    cost_amount: Math.round(subtotal * 0.83),
  };
}

function destinationForPackage(pkg) {
  return DESTINATIONS.find((d) => d.code === pkg.code) || null;
}

module.exports = { listPackages, getPackage, computeHolidayTotals, destinationForPackage };
