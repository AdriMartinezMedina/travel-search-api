package dev.adrianmartinez.travel.hotel;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import io.swagger.v3.oas.annotations.media.Schema;

/** Query parameters of {@code GET /api/hotels/search}. */
public record HotelSearchRequest(

		@Schema(example = "Palma") @NotBlank String city,

		@Schema(description = "Check-in date (yyyy-MM-dd)") @NotNull @FutureOrPresent LocalDate checkIn,

		@Schema(description = "Check-out date (yyyy-MM-dd)") @NotNull LocalDate checkOut,

		@Schema(defaultValue = "2") @Min(1) @Max(20) Integer guests,

		@Schema(defaultValue = "1") @Min(1) @Max(5) Integer rooms,

		@Schema(description = "Minimum number of stars") @Min(1) @Max(5) Integer minStars,

		@Schema(description = "Maximum price per room and night") @Positive BigDecimal maxPricePerNight,

		@Schema(defaultValue = "PRICE") HotelSort sort) {

	/** Longest stay that can be booked in one go. */
	public static final int MAX_NIGHTS = 30;

	public HotelSearchRequest {
		guests = guests == null ? 2 : guests;
		rooms = rooms == null ? 1 : rooms;
		sort = sort == null ? HotelSort.PRICE : sort;
	}

	public long nights() {
		return ChronoUnit.DAYS.between(checkIn, checkOut);
	}

	@Schema(hidden = true)
	@AssertTrue(message = "checkOut must be after checkIn and the stay can be 30 nights at most")
	public boolean isValidStay() {
		return checkIn == null || checkOut == null || (nights() >= 1 && nights() <= MAX_NIGHTS);
	}
}
