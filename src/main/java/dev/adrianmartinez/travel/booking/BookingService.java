package dev.adrianmartinez.travel.booking;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.adrianmartinez.travel.common.BusinessRuleException;
import dev.adrianmartinez.travel.common.NotFoundException;
import dev.adrianmartinez.travel.flight.Flight;
import dev.adrianmartinez.travel.flight.FlightService;
import dev.adrianmartinez.travel.hotel.Hotel;
import dev.adrianmartinez.travel.hotel.HotelService;

@Service
@Transactional
public class BookingService {

	private final BookingRepository bookings;

	private final FlightService flights;

	private final HotelService hotels;

	private final ReferenceGenerator references;

	BookingService(BookingRepository bookings, FlightService flights, HotelService hotels,
			ReferenceGenerator references) {
		this.bookings = bookings;
		this.flights = flights;
		this.hotels = hotels;
		this.references = references;
	}

	public BookingResponse bookFlight(FlightBookingRequest request) {
		Flight flight = flights.get(request.flightId());
		if (!flight.getDepartureTime().isAfter(LocalDateTime.now())) {
			throw new BusinessRuleException("Flight %s has already departed".formatted(flight.getFlightNumber()));
		}
		// Takes the seats; @Version on Flight rejects the update if someone else took them first
		flight.reserveSeats(request.seats());

		Booking booking = Booking.forFlight(references.next(), flight, request.holderName().trim(),
				request.email().trim(), request.seats());
		return BookingResponse.of(bookings.save(booking));
	}

	public BookingResponse bookHotel(HotelBookingRequest request) {
		// The hotel stays locked until the booking is saved, so two bookings cannot take the same last room
		Hotel hotel = hotels.getForUpdate(request.hotelId());
		if (request.guests() > request.rooms() * hotel.getMaxGuestsPerRoom()) {
			throw new BusinessRuleException("%d room(s) at %s fit %d guests at most".formatted(request.rooms(),
					hotel.getName(), request.rooms() * hotel.getMaxGuestsPerRoom()));
		}
		int free = hotels.freeRooms(hotel, request.checkIn(), request.checkOut());
		if (free < request.rooms()) {
			throw new BusinessRuleException("Only %d room(s) left at %s for those dates".formatted(free, hotel.getName()));
		}

		Booking booking = Booking.forHotel(references.next(), hotel, request.holderName().trim(),
				request.email().trim(), request.rooms(), request.checkIn(), request.checkOut());
		return BookingResponse.of(bookings.save(booking));
	}

	@Transactional(readOnly = true)
	public BookingResponse get(String reference) {
		return BookingResponse.of(find(reference));
	}

	/** Cancels a booking. Flight seats go back on sale; hotel rooms are free again for those dates. */
	public BookingResponse cancel(String reference) {
		Booking booking = find(reference);
		if (booking.getType() == BookingType.FLIGHT) {
			Flight flight = booking.getFlight();
			if (!flight.getDepartureTime().isAfter(LocalDateTime.now())) {
				throw new BusinessRuleException("Flight bookings cannot be cancelled after departure");
			}
			booking.cancel();
			flight.releaseSeats(booking.getQuantity());
		}
		else {
			booking.cancel();
		}
		return BookingResponse.of(booking);
	}

	private Booking find(String reference) {
		return bookings.findByReference(reference.trim().toUpperCase())
			.orElseThrow(() -> new NotFoundException("Booking %s not found".formatted(reference)));
	}
}
