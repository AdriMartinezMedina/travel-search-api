package dev.adrianmartinez.travel.hotel;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import dev.adrianmartinez.travel.booking.BookedStay;

/** Plain unit tests (no Spring) for the availability rule: the busiest night decides. */
class FreeRoomsTests {

	private static final LocalDate MON = LocalDate.of(2030, 6, 3);

	private final Hotel hotel = new Hotel("Test", "Palma", 3, BigDecimal.TEN, BigDecimal.TEN, 10, 2);

	@Test
	void allRoomsAreFreeWithoutBookings() {
		assertThat(HotelService.freeRooms(hotel, List.of(), MON, MON.plusDays(3))).isEqualTo(10);
	}

	@Test
	void bookingsOnDifferentNightsDoNotAddUp() {
		// 6 rooms on Monday night and 6 on Wednesday night: never more than 6 taken on the same night
		List<BookedStay> stays = List.of(new BookedStay(1L, MON, MON.plusDays(1), 6),
				new BookedStay(1L, MON.plusDays(2), MON.plusDays(3), 6));

		assertThat(HotelService.freeRooms(hotel, stays, MON, MON.plusDays(3))).isEqualTo(4);
	}

	@Test
	void overlappingBookingsAddUpOnTheSharedNight() {
		// Tuesday night has 4 + 5 rooms taken
		List<BookedStay> stays = List.of(new BookedStay(1L, MON, MON.plusDays(2), 4),
				new BookedStay(1L, MON.plusDays(1), MON.plusDays(3), 5));

		assertThat(HotelService.freeRooms(hotel, stays, MON, MON.plusDays(3))).isEqualTo(1);
	}

	@Test
	void checkOutDayIsNotANightOfTheStay() {
		// Leaves on Wednesday morning: Wednesday night is free
		List<BookedStay> stays = List.of(new BookedStay(1L, MON, MON.plusDays(2), 10));

		assertThat(HotelService.freeRooms(hotel, stays, MON.plusDays(2), MON.plusDays(4))).isEqualTo(10);
	}
}
