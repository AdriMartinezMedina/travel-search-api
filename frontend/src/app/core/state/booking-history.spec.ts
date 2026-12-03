import { TestBed } from '@angular/core/testing';

import { Booking } from '../api/models';
import { BookingHistory, summarize } from './booking-history';

const flightBooking: Booking = {
  reference: 'TS-7K3QXM',
  type: 'FLIGHT',
  status: 'CONFIRMED',
  holderName: 'Laura García',
  email: 'laura@example.com',
  totalPrice: 118,
  createdAt: '2030-01-01T10:00:00Z',
  flight: {
    id: 1,
    flightNumber: 'XB1234',
    airline: 'Brisa Airlines',
    origin: 'PMI',
    destination: 'MAD',
    departureTime: '2030-01-15T08:30:00',
    arrivalTime: '2030-01-15T09:45:00',
    seats: 2,
  },
};

describe('BookingHistory', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('summarizes flight and hotel bookings', () => {
    expect(summarize(flightBooking).label).toBe('PMI → MAD · XB1234');
    const hotel = summarize({
      ...flightBooking,
      type: 'HOTEL',
      flight: undefined,
      hotel: {
        id: 2,
        name: 'Hotel Port Blau',
        city: 'Palma',
        checkIn: '2030-01-15',
        checkOut: '2030-01-18',
        nights: 3,
        rooms: 1,
      },
    });
    expect(hotel.label).toBe('Hotel Port Blau · Palma');
  });

  it('keeps the newest booking first, without duplicates', () => {
    const history = TestBed.inject(BookingHistory);
    history.remember(flightBooking);
    history.remember({ ...flightBooking, reference: 'TS-AAAAAA' });
    history.remember(flightBooking);

    expect(history.items().map((i) => i.reference)).toEqual(['TS-7K3QXM', 'TS-AAAAAA']);
  });

  it('updates the status in place and persists it', () => {
    const history = TestBed.inject(BookingHistory);
    history.remember(flightBooking);
    history.remember({ ...flightBooking, reference: 'TS-AAAAAA' });
    history.update({ ...flightBooking, status: 'CANCELLED' });
    TestBed.tick();

    expect(history.items().map((i) => [i.reference, i.status])).toEqual([
      ['TS-AAAAAA', 'CONFIRMED'],
      ['TS-7K3QXM', 'CANCELLED'],
    ]);
    expect(localStorage.getItem('travel-search.bookings')).toContain('CANCELLED');
  });
});
