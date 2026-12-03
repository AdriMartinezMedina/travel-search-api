/**
 * Reference data of the demo (see DataSeeder in the backend). The API has no endpoint for airports or
 * cities, so the forms offer these to guide the user; the API Explorer still accepts any value.
 */

export interface Airport {
  code: string;
  city: string;
  name: string;
}

export const AIRPORTS: readonly Airport[] = [
  { code: 'PMI', city: 'Palma', name: 'Palma de Mallorca' },
  { code: 'MAD', city: 'Madrid', name: 'Adolfo Suárez Madrid-Barajas' },
  { code: 'BCN', city: 'Barcelona', name: 'Josep Tarradellas Barcelona-El Prat' },
  { code: 'VLC', city: 'Valencia', name: 'Valencia' },
  { code: 'AGP', city: 'Málaga', name: 'Málaga-Costa del Sol' },
  { code: 'LHR', city: 'Londres', name: 'London Heathrow' },
  { code: 'CDG', city: 'París', name: 'Paris-Charles de Gaulle' },
];

/** Routes with flights; each one is flown in both directions. */
export const ROUTES: readonly (readonly [string, string])[] = [
  ['PMI', 'MAD'],
  ['PMI', 'BCN'],
  ['PMI', 'VLC'],
  ['PMI', 'AGP'],
  ['PMI', 'LHR'],
  ['PMI', 'CDG'],
  ['MAD', 'BCN'],
  ['MAD', 'AGP'],
  ['MAD', 'LHR'],
  ['BCN', 'CDG'],
];

export function destinationsFrom(origin: string): Airport[] {
  const codes = new Set(ROUTES.flatMap(([a, b]) => (a === origin ? [b] : b === origin ? [a] : [])));
  return AIRPORTS.filter((a) => codes.has(a.code));
}

export function airport(code: string): Airport | undefined {
  return AIRPORTS.find((a) => a.code === code);
}

export interface HotelCity {
  /** Value the API expects (as stored in the demo data). */
  value: string;
  label: string;
}

export const HOTEL_CITIES: readonly HotelCity[] = [
  { value: 'Palma', label: 'Palma' },
  { value: 'Madrid', label: 'Madrid' },
  { value: 'Barcelona', label: 'Barcelona' },
  { value: 'Valencia', label: 'Valencia' },
  { value: 'Málaga', label: 'Málaga' },
  { value: 'London', label: 'Londres' },
  { value: 'Paris', label: 'París' },
];
