package dev.adrianmartinez.travel.booking;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;

/** What the customer sees about a booking. Fields that do not apply to the type are left out. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record BookingResponse(
		String reference,
		BookingType type,
		BookingStatus status,
		String holderName,
		String email,
		BigDecimal totalPrice,
		Instant createdAt,
		Instant cancelledAt,
		FlightDetails flight,
		HotelDetails hotel) {

	public record FlightDetails(Long id, String flightNumber, String airline, String origin, String destination,
			LocalDateTime departureTime, LocalDateTime arrivalTime, int seats) {
	}

	public record HotelDetails(Long id, String name, String city, LocalDate checkIn, LocalDate checkOut, long nights,
			int rooms) {
	}

	static BookingResponse of(Booking booking) {
		FlightDetails flight = null;
		HotelDetails hotel = null;
		if (booking.getType() == BookingType.FLIGHT) {
			var f = booking.getFlight();
			flight = new FlightDetails(f.getId(), f.getFlightNumber(), f.getAirline(), f.getOrigin(),
					f.getDestination(), f.getDepartureTime(), f.getArrivalTime(), booking.getQuantity());
		}
		else {
			var h = booking.getHotel();
			hotel = new HotelDetails(h.getId(), h.getName(), h.getCity(), booking.getCheckIn(), booking.getCheckOut(),
					booking.getCheckIn().until(booking.getCheckOut()).getDays(), booking.getQuantity());
		}
		return new BookingResponse(booking.getReference(), booking.getType(), booking.getStatus(),
				booking.getHolderName(), booking.getEmail(), booking.getTotalPrice(), booking.getCreatedAt(),
				booking.getCancelledAt(), flight, hotel);
	}
}
