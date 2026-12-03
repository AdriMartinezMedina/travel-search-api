import { effect, Injectable, signal } from '@angular/core';

import { Booking, BookingStatus, BookingType } from '../api/models';

/** What we remember about a booking made from this browser, so its reference is not lost. */
export interface BookingSummary {
  reference: string;
  type: BookingType;
  status: BookingStatus;
  label: string;
  totalPrice: number;
  createdAt: string;
}

const STORAGE_KEY = 'travel-search.bookings';
const MAX_ITEMS = 20;

/** Bookings made or looked up in this browser (localStorage). The API has no "list bookings" endpoint. */
@Injectable({ providedIn: 'root' })
export class BookingHistory {
  private readonly itemsSignal = signal<readonly BookingSummary[]>(load());

  readonly items = this.itemsSignal.asReadonly();

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.itemsSignal()));
      } catch {
        // Storage full or disabled: the history is a convenience, not a requirement
      }
    });
  }

  remember(booking: Booking): void {
    const summary = summarize(booking);
    this.itemsSignal.update((items) =>
      [summary, ...items.filter((i) => i.reference !== summary.reference)].slice(0, MAX_ITEMS),
    );
  }

  /** Updates a booking already in the history (e.g. after cancelling it) without moving it. */
  update(booking: Booking): void {
    this.itemsSignal.update((items) =>
      items.map((i) => (i.reference === booking.reference ? summarize(booking) : i)),
    );
  }

  forget(reference: string): void {
    this.itemsSignal.update((items) => items.filter((i) => i.reference !== reference));
  }

  clear(): void {
    this.itemsSignal.set([]);
  }
}

export function summarize(booking: Booking): BookingSummary {
  const label = booking.flight
    ? `${booking.flight.origin} → ${booking.flight.destination} · ${booking.flight.flightNumber}`
    : booking.hotel
      ? `${booking.hotel.name} · ${booking.hotel.city}`
      : booking.reference;
  return {
    reference: booking.reference,
    type: booking.type,
    status: booking.status,
    label,
    totalPrice: booking.totalPrice,
    createdAt: booking.createdAt,
  };
}

function load(): BookingSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as BookingSummary[]) : [];
  } catch {
    return [];
  }
}
