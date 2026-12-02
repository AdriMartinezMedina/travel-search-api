package dev.adrianmartinez.travel.flight;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** A flight in the search results, with the total price for the requested passengers. */
public record FlightOffer(
		Long id,
		String flightNumber,
		String airline,
		String origin,
		String destination,
		LocalDateTime departureTime,
		LocalDateTime arrivalTime,
		long durationMinutes,
		BigDecimal pricePerPassenger,
		int passengers,
		BigDecimal totalPrice,
		int seatsLeft) {

	static FlightOffer of(Flight flight, int passengers) {
		return new FlightOffer(flight.getId(), flight.getFlightNumber(), flight.getAirline(), flight.getOrigin(),
				flight.getDestination(), flight.getDepartureTime(), flight.getArrivalTime(),
				flight.duration().toMinutes(), flight.getPrice(), passengers,
				flight.getPrice().multiply(BigDecimal.valueOf(passengers)), flight.getSeatsAvailable());
	}
}
