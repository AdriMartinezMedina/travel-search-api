package dev.adrianmartinez.travel.booking;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import io.swagger.v3.oas.annotations.media.Schema;

public record FlightBookingRequest(

		@Schema(description = "Id of a flight from the search results", example = "1") @NotNull Long flightId,

		@Schema(example = "Laura García") @NotBlank @Size(max = 100) String holderName,

		@Schema(example = "laura@example.com") @NotBlank @Email String email,

		@Schema(description = "Number of seats", example = "2") @NotNull @Min(1) @Max(9) Integer seats) {
}
