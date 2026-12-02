package dev.adrianmartinez.travel.hotel;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import dev.adrianmartinez.travel.booking.BookedStay;
import dev.adrianmartinez.travel.booking.BookingRepository;
import dev.adrianmartinez.travel.common.NotFoundException;

@Service
@Transactional(readOnly = true)
public class HotelService {

	private final HotelRepository hotels;

	private final BookingRepository bookings;

	public HotelService(HotelRepository hotels, BookingRepository bookings) {
		this.hotels = hotels;
		this.bookings = bookings;
	}

	/**
	 * Hotels in the city with enough free rooms for every night of the stay
	 * and enough beds for all guests, filtered and sorted.
	 */
	public List<HotelOffer> search(HotelSearchRequest request) {
		List<Hotel> candidates = hotels.findByCityKey(Hotel.cityKey(request.city()))
			.stream()
			.filter((hotel) -> request.minStars() == null || hotel.getStars() >= request.minStars())
			.filter((hotel) -> request.maxPricePerNight() == null
					|| hotel.getPricePerNight().compareTo(request.maxPricePerNight()) <= 0)
			.filter((hotel) -> request.guests() <= request.rooms() * hotel.getMaxGuestsPerRoom())
			.toList();
		if (candidates.isEmpty()) {
			return List.of();
		}

		Map<Long, List<BookedStay>> staysByHotel = overlappingStays(
				candidates.stream().map(Hotel::getId).toList(), request.checkIn(), request.checkOut());

		return candidates.stream()
			.map((hotel) -> HotelOffer.of(hotel, request.nights(), request.rooms(), freeRooms(hotel,
					staysByHotel.getOrDefault(hotel.getId(), List.of()), request.checkIn(), request.checkOut())))
			.filter((offer) -> offer.roomsLeft() >= request.rooms())
			.sorted(request.sort().comparator())
			.toList();
	}

	public Hotel get(long id) {
		return hotels.findById(id).orElseThrow(() -> notFound(id));
	}

	/** Same as {@link #get} but locks the hotel until the end of the transaction (used when booking). */
	public Hotel getForUpdate(long id) {
		return hotels.findByIdForUpdate(id).orElseThrow(() -> notFound(id));
	}

	/** Free rooms of a hotel for every night between check-in and check-out. */
	public int freeRooms(Hotel hotel, LocalDate checkIn, LocalDate checkOut) {
		List<BookedStay> stays = overlappingStays(List.of(hotel.getId()), checkIn, checkOut)
			.getOrDefault(hotel.getId(), List.of());
		return freeRooms(hotel, stays, checkIn, checkOut);
	}

	/**
	 * The busiest night decides: a stay is only possible if there are free rooms on every night,
	 * so free rooms = total rooms - rooms booked on the busiest night of the stay.
	 */
	static int freeRooms(Hotel hotel, List<BookedStay> stays, LocalDate checkIn, LocalDate checkOut) {
		int busiestNight = checkIn.datesUntil(checkOut)
			.mapToInt((night) -> stays.stream().filter((stay) -> stay.includesNight(night)).mapToInt(BookedStay::rooms).sum())
			.max()
			.orElse(0);
		return Math.max(0, hotel.getTotalRooms() - busiestNight);
	}

	private Map<Long, List<BookedStay>> overlappingStays(Collection<Long> hotelIds, LocalDate checkIn,
			LocalDate checkOut) {
		return bookings.findConfirmedStays(hotelIds, checkIn, checkOut)
			.stream()
			.collect(Collectors.groupingBy(BookedStay::hotelId));
	}

	private static NotFoundException notFound(long id) {
		return new NotFoundException("Hotel %d not found".formatted(id));
	}
}
