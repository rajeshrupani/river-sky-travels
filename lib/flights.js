'use strict';

/**
 * Flight search engine.
 *
 * In preview mode this generates deterministic, realistic sample inventory.
 * The data shape is deliberately close to a real supplier response so a live
 * provider (Duffel, TBO, consolidator API) can replace `searchFlights` later
 * without changing the booking and payment flow.
 */

const {
  AIRPORT_BY_CODE,
  AIRLINES,
  INTL_BASE,
  INTL_CARRIERS,
  DOMESTIC_CARRIERS,
} = require('./catalog');
const { isoDate, addDaysISO, fmtTime, fmtDate, duration, mulberry32, hashString } = require('./util');

const CABINS = {
  economy: { label: 'Economy', factor: 1 },
  premium: { label: 'Premium Economy', factor: 1.65 },
  business: { label: 'Business', factor: 2.9 },
};

function haversine(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

function getRoute(fromCode, toCode) {
  const from = AIRPORT_BY_CODE[fromCode];
  const to = AIRPORT_BY_CODE[toCode];
  if (!from || !to || from.code === to.code) return null;
  const km = haversine(from, to);
  const intl = from.country !== to.country;
  const dest = intl ? to : from;
  const carriers = intl ? INTL_CARRIERS[to.code] || ['6E', 'AI', 'EK', 'QR'] : DOMESTIC_CARRIERS;
  let base;
  let minutes;
  if (intl) {
    const anchor = INTL_BASE[to.code] || INTL_BASE[from.code] || 22000;
    base = Math.round((anchor * (from.factor || 1)) / 50) * 50;
    minutes = Math.round((km / 800) * 60 + 35);
  } else {
    base = Math.round(Math.max(2600, km * 3.05) * (from.factor || 1));
    minutes = Math.round((km / 680) * 60 + 30);
  }
  return {
    from,
    to,
    km,
    intl,
    base: Math.max(1800, Math.round(base / 50) * 50),
    minutes,
    carriers: [...new Set(carriers)],
  };
}

function seasonFactor(date) {
  const month = Number(isoDate(date).slice(5, 7));
  const day = new Date(`${isoDate(date)}T12:00:00+05:30`).getUTCDay();
  let factor = 1;
  if ([12, 1].includes(month)) factor *= 1.16;
  if ([5, 6].includes(month)) factor *= 1.1;
  if ([10, 11].includes(month)) factor *= 1.06;
  if ([0, 5].includes(day)) factor *= 1.07;
  return factor;
}

function aircraftFor(rng, km) {
  if (km > 5000) return ['Boeing 787-9', 'Airbus A350-900', 'Boeing 777-300ER'][Math.floor(rng() * 3)];
  if (km > 2500) return ['Airbus A321neo', 'Boeing 737 MAX 8', 'Airbus A320neo'][Math.floor(rng() * 3)];
  return ['Airbus A320neo', 'Airbus A321neo', 'Boeing 737 MAX 8'][Math.floor(rng() * 3)];
}

function makeOffers({ from, to, date, cabin = 'economy' }) {
  const route = getRoute(from, to);
  if (!route) return [];
  const seed = hashString(`${from}|${to}|${date}|${cabin}`);
  const rng = mulberry32(seed);
  const dayFactor = seasonFactor(date);
  const slots = ['05:20', '06:05', '07:35', '09:10', '11:15', '13:00', '15:30', '17:15', '19:05', '21:20', '23:15'];
  const count = route.intl ? 11 : 9;
  const offers = [];
  const usedSlots = new Set();

  for (let i = 0; i < count; i += 1) {
    let slotIndex = Math.floor(rng() * slots.length);
    let guard = 0;
    while (usedSlots.has(slotIndex) && guard < 20) {
      slotIndex = (slotIndex + 1) % slots.length;
      guard += 1;
    }
    usedSlots.add(slotIndex);
    const departTime = slots[slotIndex];
    const code = route.carriers[Math.floor(rng() * route.carriers.length)];
    const airline = AIRLINES[code];
    const stops = route.km > 5200 ? (rng() < 0.32 ? 1 : 0) : route.km > 3000 ? (rng() < 0.18 ? 1 : 0) : 0;
    const stopMinutes = stops ? (route.km > 5200 ? 165 : 105) : 0;
    const minutes = route.minutes + stopMinutes + Math.round(rng() * 25 - 10);
    const airlineFactor = { '6E': 1.0, AI: 1.07, IX: 0.94, QP: 0.96, SG: 0.92, EK: 1.16, FZ: 1.03, TG: 1.08, SQ: 1.14, MH: 1.03, Q2: 1.09, EY: 1.12, QR: 1.13, BA: 1.18, AF: 1.16 }[code] || 1;
    const timeFactor = slotIndex <= 1 || slotIndex >= 9 ? 0.95 : slotIndex >= 5 && slotIndex <= 7 ? 1.06 : 1;
    const demand = 0.9 + rng() * 0.24;
    const stopDiscount = stops ? 0.88 : 1;
    const cabinFactor = CABINS[cabin]?.factor || 1;
    let price = route.base * dayFactor * airlineFactor * timeFactor * demand * stopDiscount * cabinFactor;
    price = Math.round(price / 50) * 50;
    const taxes = Math.round(price * 0.11 / 10) * 10;
    const fareBase = price - taxes;
    const departISO = `${date}T${departTime}:00+05:30`;
    const arriveISO = new Date(new Date(departISO).getTime() + minutes * 60000).toISOString();
    const flightNumber = `${code} ${100 + Math.floor(rng() * 8900)}`;
    const seatsLeft = 2 + Math.floor(rng() * 8);
    const flexPrice = Math.round((price * 1.16) / 50) * 50;
    const offer = {
      id: `${code}${Math.floor(rng() * 9000 + 1000)}-${from}-${to}-${date}-${i}`,
      airline: airline.name,
      code,
      flightNo: flightNumber,
      from,
      to,
      fromCity: route.from.city,
      toCity: route.to.city,
      depart: departISO,
      arrive: arriveISO,
      departTime: fmtTime(departISO),
      arriveTime: fmtTime(arriveISO),
      arriveDayOffset: isoDate(arriveISO) !== date ? 1 : 0,
      durationMin: minutes,
      duration: duration(minutes),
      stops,
      stopLabel: stops ? `${stops} stop` : 'Non-stop',
      aircraft: aircraftFor(rng, route.km),
      cabin,
      cabinLabel: CABINS[cabin]?.label || 'Economy',
      price,
      base: fareBase,
      taxes,
      fee: 199,
      seatsLeft,
      onTime: 78 + Math.floor(rng() * 17),
      refundable: false,
      fareName: 'Saver',
      baggage: route.intl ? '25 kg' : '15 kg',
      segments: [
        { from, to, depart: departISO, arrive: arriveISO, durationMin: minutes, stops, flightNo: flightNumber, airline: airline.name, code },
      ],
      fares: [
        {
          code: 'SAVER',
          name: 'Saver',
          price,
          baggage: route.intl ? '25 kg check-in + 7 kg cabin' : '15 kg check-in + 7 kg cabin',
          refundable: false,
          changeFee: 3500,
          seatsLeft,
          perks: ['Standard seat', 'Cabin bag 7 kg'],
        },
        {
          code: 'FLEX',
          name: 'Flex',
          price: flexPrice,
          baggage: '30 kg check-in + 7 kg cabin',
          refundable: true,
          changeFee: 0,
          seatsLeft: Math.max(1, Math.min(seatsLeft, 4)),
          perks: ['Free date change', 'Seat selection', 'Priority boarding'],
        },
      ],
    };
    offers.push(offer);
  }

  offers.sort((a, b) => a.price - b.price);
  offers.forEach((offer, index) => {
    offer.rank = index;
  });
  return offers;
}

function pairRoundTrip(outbound, returns) {
  if (!returns.length) return outbound;
  const paired = [];
  for (const out of outbound) {
    const sameAirline = returns.filter((r) => r.code === out.code);
    const pool = sameAirline.length ? sameAirline : returns;
    const ret = pool[out.rank % pool.length];
    const price = Math.round((out.price + ret.price) / 50) * 50;
    const flexPrice = Math.round((out.fares[1].price + ret.fares[1].price) / 50) * 50;
    const offer = {
      ...out,
      id: `${out.id}-R`,
      tripType: 'round',
      returnDate: ret.depart.slice(0, 10),
      price,
      base: out.base + ret.base,
      taxes: out.taxes + ret.taxes,
      segments: [
        out.segments[0],
        {
          from: ret.from,
          to: ret.to,
          depart: ret.depart,
          arrive: ret.arrive,
          durationMin: ret.durationMin,
          stops: ret.stops,
          flightNo: ret.flightNo,
          airline: ret.airline,
          code: ret.code,
        },
      ],
      returnFlight: {
        airline: ret.airline,
        code: ret.code,
        flightNo: ret.flightNo,
        depart: ret.depart,
        arrive: ret.arrive,
        departTime: ret.departTime,
        arriveTime: ret.arriveTime,
        durationMin: ret.durationMin,
        duration: ret.duration,
        stops: ret.stops,
      },
      fares: [
        { ...out.fares[0], price, seatsLeft: Math.min(out.seatsLeft, ret.seatsLeft) },
        { ...out.fares[1], price: flexPrice, seatsLeft: Math.min(out.fares[1].seatsLeft, ret.fares[1].seatsLeft) },
      ],
    };
    paired.push(offer);
  }
  paired.sort((a, b) => a.price - b.price);
  paired.forEach((offer, index) => {
    offer.rank = index;
  });
  return paired;
}

function searchFlights({ from, to, date, returnDate, pax = 1, cabin = 'economy' }) {
  const travelDate = date || addDaysISO(new Date(), 21);
  const outbound = makeOffers({ from, to, date: travelDate, cabin });
  let offers = outbound;
  if (returnDate) {
    const returns = makeOffers({ from: to, to: from, date: returnDate, cabin });
    offers = pairRoundTrip(outbound, returns);
  }
  const meta = {
    from,
    to,
    date: travelDate,
    returnDate: returnDate || null,
    pax,
    cabin,
    count: offers.length,
    cheapest: offers.length ? offers[0].price : 0,
    fastest: offers.length ? Math.min(...offers.map((o) => o.durationMin)) : 0,
    fromCity: AIRPORT_BY_CODE[from]?.city || from,
    toCity: AIRPORT_BY_CODE[to]?.city || to,
    tripType: returnDate ? 'round' : 'oneway',
  };
  return { offers, meta };
}

function filterOffers(offers, filters = {}) {
  let list = [...offers];
  if (filters.stops === '0') list = list.filter((o) => o.stops === 0);
  if (filters.stops === '1') list = list.filter((o) => o.stops <= 1);
  if (filters.airline) {
    const set = new Set(String(filters.airline).split(','));
    list = list.filter((o) => set.has(o.code));
  }
  if (filters.window) {
    const ranges = {
      early: [0, 6],
      morning: [6, 12],
      afternoon: [12, 18],
      evening: [18, 24],
    };
    const range = ranges[filters.window];
    if (range) {
      list = list.filter((o) => {
        const hour = Number(o.departTime.slice(0, 2));
        return hour >= range[0] && hour < range[1];
      });
    }
  }
  if (filters.maxPrice) list = list.filter((o) => o.price <= Number(filters.maxPrice));
  const sort = filters.sort || 'price';
  if (sort === 'price') list.sort((a, b) => a.price - b.price);
  if (sort === 'duration') list.sort((a, b) => a.durationMin - b.durationMin);
  if (sort === 'depart') list.sort((a, b) => a.depart.localeCompare(b.depart));
  return list;
}

function fareFor(offer, fareCode) {
  return offer.fares.find((f) => f.code === String(fareCode || '').toUpperCase()) || offer.fares[0];
}

function computeFlightTotals(offer, fareCode, pax) {
  const fare = fareFor(offer, fareCode);
  const adults = Math.max(1, Number(pax.adults) || 1);
  const children = Math.max(0, Number(pax.children) || 0);
  const infants = Math.max(0, Number(pax.infants) || 0);
  const perAdult = fare.price;
  const perChild = Math.round(perAdult * 0.9);
  const perInfant = Math.round(perAdult * 0.15);
  const subtotal = perAdult * adults + perChild * children + perInfant * infants;
  const fee = 199;
  const total = Math.round(subtotal + fee);
  return {
    fare,
    pax: { adults, children, infants },
    perAdult,
    perChild,
    perInfant,
    subtotal,
    fee,
    discount: 0,
    total,
    base_amount: subtotal,
    tax_amount: 0,
    fee_amount: fee,
    cost_amount: Math.round(subtotal * 0.92),
  };
}

function offersByAirline(offers) {
  const map = new Map();
  for (const offer of offers) {
    if (!map.has(offer.code)) map.set(offer.code, { code: offer.code, name: offer.airline, count: 0, cheapest: offer.price });
    const entry = map.get(offer.code);
    entry.count += 1;
    entry.cheapest = Math.min(entry.cheapest, offer.price);
  }
  return [...map.values()].sort((a, b) => a.cheapest - b.cheapest);
}

module.exports = {
  CABINS,
  getRoute,
  searchFlights,
  filterOffers,
  fareFor,
  computeFlightTotals,
  offersByAirline,
  makeOffers,
};
