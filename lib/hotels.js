'use strict';

const { DESTINATIONS, DEST_BY_CODE, AIRPORT_BY_CODE } = require('./catalog');
const { nights, isoDate, addDaysISO } = require('./util');

function resolveDestination(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (DEST_BY_CODE[upper]) return DEST_BY_CODE[upper];
  const byCity = DESTINATIONS.find(
    (d) => d.city.toLowerCase() === raw.toLowerCase() || d.code === upper
  );
  if (byCity) return byCity;
  const airport = AIRPORT_BY_CODE[upper];
  if (airport) {
    return DESTINATIONS.find((d) => d.code === airport.code) || null;
  }
  return null;
}

function priceForNight(basePrice, date, rngFactor = 1) {
  const day = new Date(`${isoDate(date)}T12:00:00+05:30`).getUTCDay();
  const weekend = [5, 6].includes(day) ? 1.12 : 1;
  const month = Number(isoDate(date).slice(5, 7));
  const season = [12, 1, 2].includes(month) ? 1.14 : [5, 6].includes(month) ? 1.06 : 1;
  return Math.round((basePrice * weekend * season * rngFactor) / 100) * 100;
}

function searchHotels({ destination, checkIn, checkOut, rooms = 1, guests = 2 }) {
  const dest = resolveDestination(destination);
  const start = checkIn || addDaysISO(new Date(), 14);
  const end = checkOut || addDaysISO(start, 3);
  const stay = nights(start, end);
  const roomCount = Math.max(1, Number(rooms) || 1);
  if (!dest) {
    return { hotels: [], meta: { destination, checkIn: start, checkOut: end, nights: stay, rooms: roomCount, guests: Number(guests) || 2 } };
  }
  const hotels = dest.hotels.map((hotel, index) => {
    const nightly = priceForNight(hotel.price, start, 1 + index * 0.03);
    const roomOptions = hotel.rooms.map((room, roomIndex) => {
      const roomNightly = nightly + room.extra;
      const subtotal = roomNightly * stay * roomCount;
      const taxes = Math.round(subtotal * 0.12);
      return {
        index: roomIndex,
        name: room.name,
        extra: room.extra,
        nightly: roomNightly,
        subtotal,
        taxes,
        total: subtotal + taxes,
      };
    });
    return {
      ...hotel,
      id: `${dest.code}-${index + 1}`,
      destination: dest.city,
      destinationCode: dest.code,
      image: `art-${dest.code.toLowerCase()}`,
      palette: dest.palette,
      checkIn: start,
      checkOut: end,
      nights: stay,
      rooms: roomCount,
      guests: Number(guests) || 2,
      roomOptions,
      fromPrice: roomOptions[0].nightly,
      totalFrom: roomOptions[0].total,
      ratingLabel: hotel.rating >= 4.7 ? 'Exceptional' : hotel.rating >= 4.4 ? 'Excellent' : 'Very good',
      sample: true,
    };
  });
  hotels.sort((a, b) => a.totalFrom - b.totalFrom);
  return {
    hotels,
    meta: {
      destination: dest.city,
      destinationCode: dest.code,
      checkIn: start,
      checkOut: end,
      nights: stay,
      rooms: roomCount,
      guests: Number(guests) || 2,
      count: hotels.length,
    },
  };
}

function computeHotelTotals(hotel, roomIndex, checkIn, checkOut, rooms) {
  const stay = nights(checkIn, checkOut);
  const room = hotel.roomOptions[Number(roomIndex) || 0] || hotel.roomOptions[0];
  const roomCount = Math.max(1, Number(rooms) || 1);
  const subtotal = room.nightly * stay * roomCount;
  const taxes = Math.round(subtotal * 0.12);
  const total = subtotal + taxes;
  return {
    room,
    nights: stay,
    rooms: roomCount,
    subtotal,
    taxes,
    total,
    base_amount: subtotal,
    tax_amount: taxes,
    fee_amount: 0,
    cost_amount: Math.round(total * 0.86),
  };
}

module.exports = { resolveDestination, searchHotels, computeHotelTotals, priceForNight };
