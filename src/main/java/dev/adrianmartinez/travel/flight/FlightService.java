package dev.adrianmartinez.travel.flight;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.adrianmartinez.travel.common.NotFoundException;

@Service
@Transactional(readOnly = true)
public class FlightService {

	private final FlightRepository flights;

	public FlightService(FlightRepository flights) {
		this.flights = flights;
	}

	/**
	 * Flights on the requested day with enough free seats, filtered by price and sorted.
	 * Flights that have already left today are not offered.
	 */
	public List<FlightOffer> search(FlightSearchRequest request) {
		LocalDateTime from = request.date().atStartOfDay();
		LocalDateTime now = LocalDateTime.now();
		if (from.isBefore(now)) {
			from = now;
		}
		LocalDateTime to = request.date().plusDays(1).atStartOfDay();

		return flights
			.findByOriginAndDestinationAndDepartureTimeBetweenAndSeatsAvailableGreaterThanEqual(request.origin(),
					request.destination(), from, to, request.passengers())
			.stream()
			.filter((flight) -> request.maxPrice() == null || flight.getPrice().compareTo(request.maxPrice()) <= 0)
			.sorted(request.sort().comparator())
			.map((flight) -> FlightOffer.of(flight, request.passengers()))
			.toList();
	}

	public Flight get(long id) {
		return flights.findById(id).orElseThrow(() -> new NotFoundException("Flight %d not found".formatted(id)));
	}
}
