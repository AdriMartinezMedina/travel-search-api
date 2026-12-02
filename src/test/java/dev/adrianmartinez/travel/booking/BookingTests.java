package dev.adrianmartinez.travel.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import dev.adrianmartinez.travel.ApiTestSupport;
import dev.adrianmartinez.travel.flight.Flight;
import dev.adrianmartinez.travel.hotel.Hotel;

class BookingTests extends ApiTestSupport {

	@Test
	void bookingAFlightTakesTheSeatsAndCancellingGivesThemBack() throws Exception {
		Flight flight = flight("XS2001", "PMI", "LHR", TOMORROW.atTime(8, 0), 140, "99.90", 10);

		String json = bookFlight(flight.getId(), 3).andExpect(status().isCreated())
			.andExpect(header().string("Location", matchesPattern("/api/bookings/TS-[A-Z2-9]{6}")))
			.andExpect(jsonPath("$.status").value("CONFIRMED"))
			.andExpect(jsonPath("$.totalPrice").value(299.70))
			.andExpect(jsonPath("$.flight.seats").value(3))
			.andExpect(jsonPath("$.hotel").doesNotExist())
			.andReturn()
			.getResponse()
			.getContentAsString();
		assertThat(flights.findById(flight.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(7);

		String reference = JsonPath.read(json, "$.reference");
		mvc.perform(delete("/api/bookings/" + reference))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.status").value("CANCELLED"));
		assertThat(flights.findById(flight.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(10);
	}

	@Test
	void cannotBookMoreSeatsThanAreLeft() throws Exception {
		Flight flight = flight("XS2002", "PMI", "LHR", TOMORROW.atTime(8, 0), 140, "99.90", 2);

		bookFlight(flight.getId(), 3).andExpect(status().isConflict())
			.andExpect(jsonPath("$.detail").value("Only 2 seat(s) left on flight XS2002"));
	}

	@Test
	void aBookingCannotBeCancelledTwice() throws Exception {
		Flight flight = flight("XS2003", "PMI", "CDG", TOMORROW.atTime(8, 0), 115, "70.00", 10);
		String reference = JsonPath.read(
				bookFlight(flight.getId(), 1).andReturn().getResponse().getContentAsString(), "$.reference");

		mvc.perform(delete("/api/bookings/" + reference)).andExpect(status().isOk());
		mvc.perform(delete("/api/bookings/" + reference)).andExpect(status().isConflict());
	}

	@Test
	void referencesAreCaseInsensitiveAndUnknownOnesReturn404() throws Exception {
		Flight flight = flight("XS2004", "PMI", "CDG", TOMORROW.atTime(8, 0), 115, "70.00", 10);
		String reference = JsonPath.read(
				bookFlight(flight.getId(), 1).andReturn().getResponse().getContentAsString(), "$.reference");

		mvc.perform(get("/api/bookings/" + reference.toLowerCase())).andExpect(status().isOk());
		mvc.perform(get("/api/bookings/TS-NOPE99"))
			.andExpect(status().isNotFound())
			.andExpect(jsonPath("$.title").value("Not found"));
	}

	@Test
	void cannotBookAHotelWithoutFreeRoomsForThoseDates() throws Exception {
		Hotel hotel = hotel("Tiny", "Palma", 3, "80", 1);

		bookHotel(hotel.getId(), 1).andExpect(status().isCreated()).andExpect(jsonPath("$.totalPrice").value(160.00));
		bookHotel(hotel.getId(), 1).andExpect(status().isConflict())
			.andExpect(jsonPath("$.detail").value("Only 0 room(s) left at Tiny for those dates"));
	}

	@Test
	void rejectsInvalidBookingData() throws Exception {
		mvc.perform(post("/api/bookings/flights").contentType(MediaType.APPLICATION_JSON)
			.content("""
					{"flightId": 1, "holderName": " ", "email": "not-an-email", "seats": 0}
					"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.errors.holderName").exists())
			.andExpect(jsonPath("$.errors.email").exists())
			.andExpect(jsonPath("$.errors.seats").exists());
	}

	private ResultActions bookFlight(long flightId, int seats) throws Exception {
		return mvc.perform(post("/api/bookings/flights").contentType(MediaType.APPLICATION_JSON).content("""
				{"flightId": %d, "holderName": "Laura García", "email": "laura@example.com", "seats": %d}
				""".formatted(flightId, seats)));
	}

	private ResultActions bookHotel(long hotelId, int rooms) throws Exception {
		return mvc.perform(post("/api/bookings/hotels").contentType(MediaType.APPLICATION_JSON).content("""
				{"hotelId": %d, "holderName": "Laura García", "email": "laura@example.com",
				 "checkIn": "%s", "checkOut": "%s", "rooms": %d, "guests": 2}
				""".formatted(hotelId, TOMORROW, TOMORROW.plusDays(2), rooms)));
	}
}
