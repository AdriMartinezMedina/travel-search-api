package dev.adrianmartinez.travel.flight;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

import io.swagger.v3.oas.annotations.media.Schema;

/** Query parameters of {@code GET /api/flights/search}. */
public record FlightSearchRequest(

		@Schema(description = "IATA code of the departure airport", example = "PMI")
		@NotNull @Pattern(regexp = "[A-Za-z]{3}", message = "must be a 3-letter IATA code") String origin,

		@Schema(description = "IATA code of the arrival airport", example = "MAD")
		@NotNull @Pattern(regexp = "[A-Za-z]{3}", message = "must be a 3-letter IATA code") String destination,

		@Schema(description = "Departure date (yyyy-MM-dd)")
		@NotNull @FutureOrPresent LocalDate date,

		@Schema(description = "Number of passengers", defaultValue = "1")
		@Min(1) @Max(9) Integer passengers,

		@Schema(description = "Maximum price per passenger")
		@Positive BigDecimal maxPrice,

		@Schema(description = "Sort order", defaultValue = "PRICE")
		FlightSort sort) {

	public FlightSearchRequest {
		origin = origin == null ? null : origin.toUpperCase();
		destination = destination == null ? null : destination.toUpperCase();
		passengers = passengers == null ? 1 : passengers;
		sort = sort == null ? FlightSort.PRICE : sort;
	}

	@Schema(hidden = true)
	@AssertTrue(message = "origin and destination must be different")
	public boolean isDifferentAirports() {
		return origin == null || !origin.equals(destination);
	}
}
