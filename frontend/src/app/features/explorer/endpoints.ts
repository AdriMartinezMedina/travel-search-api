import { addDays, toIsoDate, today } from '../../shared/dates';

/**
 * Ids of a real flight and hotel, read from the API when the Explorer opens. They cannot be fixed:
 * the database assigns them, and the public demo recreates its data every day.
 */
export interface ExampleIds {
  flightId: number;
  hotelId: number;
}

/** Used until the real ids arrive (or if the API cannot be reached). */
export const FALLBACK_IDS: ExampleIds = { flightId: 1, hotelId: 1 };

export type ParamType = 'string' | 'integer' | 'number' | 'date' | 'enum';

export interface ParamDef {
  name: string;
  in: 'path' | 'query';
  type: ParamType;
  required?: boolean;
  description: string;
  options?: string[];
  /** Example value put in the form. */
  example?: (ids: ExampleIds) => string;
}

export interface EndpointDef {
  id: string;
  group: 'Vuelos' | 'Hoteles' | 'Reservas' | 'Sistema';
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  summary: string;
  description: string;
  params: ParamDef[];
  body?: (ids: ExampleIds) => unknown;
  responses: { status: number; description: string }[];
}

const inDays = (days: number) => () => toIsoDate(addDays(today(), days));

/** Every public endpoint of the API, as documented in OpenAPI (`/v3/api-docs`). */
export const ENDPOINTS: readonly EndpointDef[] = [
  {
    id: 'searchFlights',
    group: 'Vuelos',
    method: 'GET',
    path: '/api/flights/search',
    summary: 'Buscar vuelos de una ruta y día',
    description: 'Solo devuelve vuelos con plazas suficientes para todos los pasajeros.',
    params: [
      {
        name: 'origin',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Código IATA de salida',
        example: () => 'PMI',
      },
      {
        name: 'destination',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Código IATA de llegada',
        example: () => 'MAD',
      },
      {
        name: 'date',
        in: 'query',
        type: 'date',
        required: true,
        description: 'Fecha de salida (yyyy-MM-dd)',
        example: inDays(7),
      },
      {
        name: 'passengers',
        in: 'query',
        type: 'integer',
        description: 'Pasajeros, 1–9 (por defecto 1)',
        example: () => '2',
      },
      { name: 'maxPrice', in: 'query', type: 'number', description: 'Precio máximo por pasajero' },
      {
        name: 'sort',
        in: 'query',
        type: 'enum',
        options: ['PRICE', 'DURATION', 'DEPARTURE'],
        description: 'Orden (por defecto PRICE)',
      },
    ],
    responses: [
      { status: 200, description: 'Lista de ofertas (puede estar vacía)' },
      {
        status: 400,
        description: 'Parámetros no válidos (p. ej. origen = destino o fecha pasada)',
      },
    ],
  },
  {
    id: 'getFlight',
    group: 'Vuelos',
    method: 'GET',
    path: '/api/flights/{id}',
    summary: 'Detalle de un vuelo',
    description: 'Datos del vuelo y plazas libres en este momento.',
    params: [
      {
        name: 'id',
        in: 'path',
        type: 'integer',
        required: true,
        description: 'Id del vuelo',
        example: (ids) => String(ids.flightId),
      },
    ],
    responses: [
      { status: 200, description: 'El vuelo' },
      { status: 404, description: 'No existe' },
    ],
  },
  {
    id: 'searchHotels',
    group: 'Hoteles',
    method: 'GET',
    path: '/api/hotels/search',
    summary: 'Buscar hoteles en una ciudad para unas fechas',
    description:
      'Solo devuelve hoteles con habitaciones libres todas las noches de la estancia (manda la noche más ocupada).',
    params: [
      {
        name: 'city',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Ciudad (sin distinguir acentos)',
        example: () => 'Palma',
      },
      {
        name: 'checkIn',
        in: 'query',
        type: 'date',
        required: true,
        description: 'Entrada (yyyy-MM-dd)',
        example: inDays(14),
      },
      {
        name: 'checkOut',
        in: 'query',
        type: 'date',
        required: true,
        description: 'Salida, 1–30 noches después',
        example: inDays(17),
      },
      {
        name: 'guests',
        in: 'query',
        type: 'integer',
        description: 'Huéspedes, 1–20 (por defecto 2)',
      },
      {
        name: 'rooms',
        in: 'query',
        type: 'integer',
        description: 'Habitaciones, 1–5 (por defecto 1)',
      },
      { name: 'minStars', in: 'query', type: 'integer', description: 'Estrellas mínimas, 1–5' },
      {
        name: 'maxPricePerNight',
        in: 'query',
        type: 'number',
        description: 'Precio máximo por habitación y noche',
      },
      {
        name: 'sort',
        in: 'query',
        type: 'enum',
        options: ['PRICE', 'RATING', 'STARS'],
        description: 'Orden (por defecto PRICE)',
      },
    ],
    responses: [
      { status: 200, description: 'Lista de ofertas (puede estar vacía)' },
      { status: 400, description: 'Parámetros no válidos (p. ej. salida antes de la entrada)' },
    ],
  },
  {
    id: 'getHotel',
    group: 'Hoteles',
    method: 'GET',
    path: '/api/hotels/{id}',
    summary: 'Detalle de un hotel',
    description: 'Incluye el total de habitaciones y los huéspedes que caben en cada una.',
    params: [
      {
        name: 'id',
        in: 'path',
        type: 'integer',
        required: true,
        description: 'Id del hotel',
        example: (ids) => String(ids.hotelId),
      },
    ],
    responses: [
      { status: 200, description: 'El hotel' },
      { status: 404, description: 'No existe' },
    ],
  },
  {
    id: 'bookFlight',
    group: 'Reservas',
    method: 'POST',
    path: '/api/bookings/flights',
    summary: 'Reservar plazas en un vuelo',
    description: 'Devuelve 201 con la reserva y su localizador en la cabecera Location.',
    params: [],
    body: (ids) => ({
      flightId: ids.flightId,
      holderName: 'Laura García',
      email: 'laura@example.com',
      seats: 2,
    }),
    responses: [
      { status: 201, description: 'Reserva creada' },
      { status: 400, description: 'Campos no válidos' },
      { status: 404, description: 'El vuelo no existe' },
      { status: 409, description: 'No quedan plazas suficientes o el vuelo ya ha salido' },
    ],
  },
  {
    id: 'bookHotel',
    group: 'Reservas',
    method: 'POST',
    path: '/api/bookings/hotels',
    summary: 'Reservar habitaciones de hotel',
    description:
      'Devuelve 201 con la reserva. El hotel se bloquea mientras se comprueba la disponibilidad.',
    params: [],
    body: (ids) => ({
      hotelId: ids.hotelId,
      holderName: 'Laura García',
      email: 'laura@example.com',
      checkIn: inDays(14)(),
      checkOut: inDays(17)(),
      rooms: 1,
      guests: 2,
    }),
    responses: [
      { status: 201, description: 'Reserva creada' },
      { status: 400, description: 'Campos no válidos' },
      { status: 404, description: 'El hotel no existe' },
      { status: 409, description: 'Sin habitaciones libres alguna noche o los huéspedes no caben' },
    ],
  },
  {
    id: 'getBooking',
    group: 'Reservas',
    method: 'GET',
    path: '/api/bookings/{reference}',
    summary: 'Consultar una reserva',
    description: 'Por su localizador, p. ej. TS-7K3QXM.',
    params: [
      { name: 'reference', in: 'path', type: 'string', required: true, description: 'Localizador' },
    ],
    responses: [
      { status: 200, description: 'La reserva' },
      { status: 404, description: 'No existe' },
    ],
  },
  {
    id: 'cancelBooking',
    group: 'Reservas',
    method: 'DELETE',
    path: '/api/bookings/{reference}',
    summary: 'Cancelar una reserva',
    description: 'Libera plazas o habitaciones. La reserva se conserva con estado CANCELLED.',
    params: [
      { name: 'reference', in: 'path', type: 'string', required: true, description: 'Localizador' },
    ],
    responses: [
      { status: 200, description: 'La reserva cancelada' },
      { status: 404, description: 'No existe' },
      { status: 409, description: 'Ya estaba cancelada o el vuelo ya ha salido' },
    ],
  },
  {
    id: 'health',
    group: 'Sistema',
    method: 'GET',
    path: '/actuator/health',
    summary: 'Estado del servicio',
    description: 'Spring Boot Actuator: UP si la aplicación y la base de datos responden.',
    params: [],
    responses: [
      { status: 200, description: 'UP' },
      { status: 503, description: 'DOWN' },
    ],
  },
  {
    id: 'apiDocs',
    group: 'Sistema',
    method: 'GET',
    path: '/v3/api-docs',
    summary: 'Contrato OpenAPI 3',
    description: 'La especificación completa del API en JSON, generada por springdoc-openapi.',
    params: [],
    responses: [{ status: 200, description: 'Documento OpenAPI' }],
  },
];

/** Ready-made requests that show how the API reports each kind of error. */
export interface Scenario {
  label: string;
  expected: number;
  endpoint: string;
  values?: Record<string, string>;
  body?: (ids: ExampleIds) => unknown;
}

export const SCENARIOS: readonly Scenario[] = [
  {
    label: 'Origen igual al destino',
    expected: 400,
    endpoint: 'searchFlights',
    values: { origin: 'PMI', destination: 'PMI' },
  },
  {
    label: 'Fecha en el pasado',
    expected: 400,
    endpoint: 'searchFlights',
    values: { date: '2020-01-01' },
  },
  {
    label: 'Estancia de 0 noches',
    expected: 400,
    endpoint: 'searchHotels',
    values: { checkOut: inDays(14)() },
  },
  {
    label: 'Reserva con email y plazas no válidos',
    expected: 400,
    endpoint: 'bookFlight',
    body: (ids) => ({ flightId: ids.flightId, holderName: '', email: 'no-es-un-email', seats: 0 }),
  },
  { label: 'Vuelo inexistente', expected: 404, endpoint: 'getFlight', values: { id: '999999' } },
  {
    label: 'Localizador inexistente',
    expected: 404,
    endpoint: 'getBooking',
    values: { reference: 'TS-ZZZZZZ' },
  },
  {
    label: 'Más huéspedes de los que caben',
    expected: 409,
    endpoint: 'bookHotel',
    body: (ids) => ({
      hotelId: ids.hotelId,
      holderName: 'Laura García',
      email: 'laura@example.com',
      checkIn: inDays(14)(),
      checkOut: inDays(15)(),
      rooms: 1,
      guests: 20,
    }),
  },
];
