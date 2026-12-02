package dev.adrianmartinez.travel.hotel;

import java.util.Comparator;

public enum HotelSort {

	/** Cheapest first. */
	PRICE(Comparator.comparing(HotelOffer::pricePerNight)),
	/** Best guest rating first. */
	RATING(Comparator.comparing(HotelOffer::rating).reversed()),
	/** Most stars first. */
	STARS(Comparator.comparingInt(HotelOffer::stars).reversed());

	private final Comparator<HotelOffer> comparator;

	HotelSort(Comparator<HotelOffer> comparator) {
		this.comparator = comparator.thenComparing(HotelOffer::name);
	}

	Comparator<HotelOffer> comparator() {
		return comparator;
	}
}
