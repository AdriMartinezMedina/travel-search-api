package dev.adrianmartinez.travel.booking;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import io.swagger.v3.oas.annotations.media.Schema;

import dev.adrianmartinez.travel.hotel.HotelSearchRequest;

public record HotelBookingRequest(

		@Schema(description = "Id of a hotel from the search results", example = "1") @NotNull Long hotelId,

		@Schema(example = "Laura García") @NotBlank @Size(max = 100) String holderName,

		@Schema(example = "laura@example.com") @NotBlank @Email String email,

		@NotNull @FutureOrPresent LocalDate checkIn,

		@NotNull LocalDate checkOut,

		@Schema(example = "1") @NotNull @Min(1) @Max(5) Integer rooms,

		@Schema(example = "2") @NotNull @Min(1) @Max(20) Integer guests) {

	@Schema(hidden = true)
	@AssertTrue(message = "checkOut must be after checkIn and the stay can be 30 nights at most")
	public boolean isValidStay() {
		if (checkIn == null || checkOut == null) {
			return true;
		}
		long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
		return nights >= 1 && nights <= HotelSearchRequest.MAX_NIGHTS;
	}
}
