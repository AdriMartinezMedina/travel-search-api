package dev.adrianmartinez.travel.hotel;

import java.math.BigDecimal;

/** A hotel in the search results, with the total price of the stay. */
public record HotelOffer(
		Long id,
		String name,
		String city,
		int stars,
		BigDecimal rating,
		BigDecimal pricePerNight,
		long nights,
		int rooms,
		BigDecimal totalPrice,
		int roomsLeft) {

	static HotelOffer of(Hotel hotel, long nights, int rooms, int roomsLeft) {
		BigDecimal total = hotel.getPricePerNight().multiply(BigDecimal.valueOf(nights * rooms));
		return new HotelOffer(hotel.getId(), hotel.getName(), hotel.getCity(), hotel.getStars(), hotel.getRating(),
				hotel.getPricePerNight(), nights, rooms, total, roomsLeft);
	}
}
