package dev.adrianmartinez.travel.flight;

import java.util.Comparator;

public enum FlightSort {

	/** Cheapest first. */
	PRICE(Comparator.comparing(Flight::getPrice)),
	/** Shortest flight first. */
	DURATION(Comparator.comparing(Flight::duration)),
	/** Earliest departure first. */
	DEPARTURE(Comparator.comparing(Flight::getDepartureTime));

	private final Comparator<Flight> comparator;

	FlightSort(Comparator<Flight> comparator) {
		// Ties are broken by departure time so results are always in a stable order
		this.comparator = comparator.thenComparing(Flight::getDepartureTime);
	}

	Comparator<Flight> comparator() {
		return comparator;
	}
}
