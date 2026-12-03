/**
 * Types of the Travel Search API, mirroring the Java records of the backend
 * (FlightOffer, HotelOffer, Hotel, BookingResponse...). Dates travel as ISO strings:
 * LocalDate as `2030-01-15`, LocalDateTime as `2030-01-15T08:30:00` and Instant with a `Z`.
 */

export type FlightSort = 'PRICE' | 'DURATION' | 'DEPARTURE';
export type HotelSort = 'PRICE' | 'RATING' | 'STARS';

export interface FlightSearchParams {
  origin: string;
  destination: string;
  /** yyyy-MM-dd */
  date: string;
  passengers?: number;
  maxPrice?: number | null;
  sort?: FlightSort;
}

export interface FlightOffer {
  id: number;
  flightNumber: string;
  airline: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  pricePerPassenger: number;
  passengers: number;
  totalPrice: number;
  seatsLeft: number;
}

export interface HotelSearchParams {
  city: string;
  checkIn: string;
  checkOut: string;
  guests?: number;
  rooms?: number;
  minStars?: number | null;
  maxPricePerNight?: number | null;
  sort?: HotelSort;
}

export interface HotelOffer {
  id: number;
  name: string;
  city: string;
  stars: number;
  rating: number;
  pricePerNight: number;
  nights: number;
  rooms: number;
  totalPrice: number;
  roomsLeft: number;
}

export interface Hotel {
  id: number;
  name: string;
  city: string;
  stars: number;
  rating: number;
  pricePerNight: number;
  totalRooms: number;
  maxGuestsPerRoom: number;
}

export interface FlightBookingRequest {
  flightId: number;
  holderName: string;
  email: string;
  seats: number;
}

export interface HotelBookingRequest {
  hotelId: number;
  holderName: string;
  email: string;
  checkIn: string;
  checkOut: string;
  rooms: number;
  guests: number;
}

export type BookingType = 'FLIGHT' | 'HOTEL';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookedFlight {
  id: number;
  flightNumber: string;
  airline: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  seats: number;
}

export interface BookedHotel {
  id: number;
  name: string;
  city: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: number;
}

export interface Booking {
  reference: string;
  type: BookingType;
  status: BookingStatus;
  holderName: string;
  email: string;
  totalPrice: number;
  createdAt: string;
  cancelledAt?: string;
  flight?: BookedFlight;
  hotel?: BookedHotel;
}

export interface Health {
  status: 'UP' | 'DOWN' | 'OUT_OF_SERVICE' | 'UNKNOWN' | string;
}
