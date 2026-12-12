'use strict';

/**
 * Heuristic parser for travel confirmation emails.
 * It is intentionally conservative: the desk reviews every parsed email before
 * it becomes a booking. Supplier PDFs can be attached for manual reference.
 */

const AIRLINES = [
  'IndiGo', 'Air India Express', 'Air India', 'Akasa Air', 'SpiceJet', 'Emirates', 'flydubai',
  'Thai Airways', 'Singapore Airlines', 'Malaysia Airlines', 'Maldivian', 'Etihad', 'Qatar Airways',
  'British Airways', 'Air France', 'Vistara', 'GOFIRST', 'AirAsia',
];

const MONTHS = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function stripHtml(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ');
}

function parseDate(text) {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = text.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2})\b/);
  if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;
  const named = text.match(/\b(\d{1,2})\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]+(20\d{2})\b/i);
  if (named) {
    return `${named[3]}-${MONTHS[named[2].toLowerCase()]}-${String(named[1]).padStart(2, '0')}`;
  }
  return '';
}

function parseTicketEmail({ subject = '', text = '', html = '', from = '' } = {}) {
  const body = `${text || ''} ${stripHtml(html)}`.trim();
  const hay = `${subject || ''}\n${body}`;
  const upper = hay.toUpperCase();

  let pnr = '';
  const pnrPatterns = [
    /(?:PNR|BOOKING\s*(?:ID|NO|NUMBER|REF(?:ERENCE)?)|CONFIRMATION\s*(?:NO|NUMBER|ID)?|E-?TICKET\s*(?:NO|NUMBER)|TICKET\s*(?:NO|NUMBER))\s*[:#\-]?\s*([A-Z0-9]{5,10})\b/i,
    /\bPNR\s*[:\-]?\s*([A-Z0-9]{6})\b/i,
  ];
  for (const pattern of pnrPatterns) {
    const match = hay.match(pattern);
    if (match) {
      pnr = match[1].toUpperCase();
      break;
    }
  }

  let amount = 0;
  const currencyAmounts = [...hay.matchAll(/(?:INR|₹|Rs\.?|USD|\$)\s*([\d,]{3,12}(?:\.\d{1,2})?)/gi)]
    .map((m) => Number(String(m[1]).replace(/,/g, '')))
    .filter((n) => n >= 500 && n <= 5_000_000);
  if (currencyAmounts.length) amount = Math.max(...currencyAmounts);
  else {
    const plain = [...hay.matchAll(/\b(?:total|amount paid|grand total)\s*[:₹]?\s*([\d,]{4,12}(?:\.\d{1,2})?)/gi)]
      .map((m) => Number(String(m[1]).replace(/,/g, '')));
    if (plain.length) amount = Math.max(...plain);
  }

  const travelDate = parseDate(body);
  const routeMatch = body.match(/\b([A-Z]{3})\s*(?:→|->|—|–|-|TO)\s*([A-Z]{3})\b/);
  const route = routeMatch ? `${routeMatch[1]} → ${routeMatch[2]}` : '';

  const airline = AIRLINES.find((name) => upper.includes(name.toUpperCase())) || '';
  const isHotel = /\bhotel\b|\bresort\b|\bvilla\b|\broom\s*type\b|\bcheck[\s-]?in\b|\bstay\b/i.test(hay);
  const isHoliday = /holiday\s*package|tour\s*package|itinerary|day\s*1|sightseeing/i.test(hay);
  const flightSignal = /\bPNR\b|\bSector\b|\bFlight\b|\bAirline\b|e-?ticket/i.test(hay);
  const service = isHoliday ? 'holiday' : flightSignal ? 'flight' : isHotel ? 'hotel' : 'flight';

  const paxMatch = hay.match(/\b(\d{1,2})\s*(?:ADULT|PAX|TRAVELLER|TRAVELER|GUEST)/i);
  const pax = paxMatch ? Number(paxMatch[1]) : 1;

  const emailMatch = hay.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = hay.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/);

  let confidence = 0;
  if (pnr) confidence += 40;
  if (amount) confidence += 25;
  if (travelDate) confidence += 15;
  if (route) confidence += 10;
  if (airline) confidence += 10;

  return {
    pnr,
    amount: amount || 0,
    currency: 'INR',
    travelDate,
    route,
    airline,
    service,
    pax,
    customer: '',
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[1] : '',
    from: from || '',
    confidence,
    needsReview: confidence < 55,
  };
}

module.exports = { parseTicketEmail, stripHtml };
