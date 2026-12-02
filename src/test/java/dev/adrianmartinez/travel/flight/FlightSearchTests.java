package dev.adrianmartinez.travel.flight;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import dev.adrianmartinez.travel.ApiTestSupport;

class FlightSearchTests extends ApiTestSupport {

	@BeforeEach
	void flights() {
		flight("XB1001", "PMI", "MAD", TOMORROW.atTime(9, 0), 75, "80.00", 50);
		flight("XB1002", "PMI", "MAD", TOMORROW.atTime(13, 0), 90, "55.00", 50);
		flight("XB1003", "PMI", "MAD", TOMORROW.atTime(18, 0), 70, "65.00", 1);
		flight("XB1004", "PMI", "BCN", TOMORROW.atTime(10, 0), 50, "30.00", 50);
		flight("XB1005", "PMI", "MAD", TOMORROW.plusDays(1).atTime(9, 0), 75, "20.00", 50);
	}

	@Test
	void returnsFlightsOfTheRouteAndDayCheapestFirst() throws Exception {
		mvc.perform(get("/api/flights/search").param("origin", "pmi").param("destination", "MAD")
			.param("date", TOMORROW.toString()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[*].flightNumber", contains("XB1002", "XB1003", "XB1001")));
	}

	@Test
	void leavesOutFlightsWithoutSeatsForEveryoneAndAddsUpTheTotal() throws Exception {
		mvc.perform(get("/api/flights/search").param("origin", "PMI").param("destination", "MAD")
			.param("date", TOMORROW.toString()).param("passengers", "2"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$", hasSize(2)))
			.andExpect(jsonPath("$[0].totalPrice").value(110.00));
	}

	@Test
	void sortsByDurationAndFiltersByMaxPrice() throws Exception {
		mvc.perform(get("/api/flights/search").param("origin", "PMI").param("destination", "MAD")
			.param("date", TOMORROW.toString()).param("sort", "DURATION").param("maxPrice", "70"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[*].flightNumber", contains("XB1003", "XB1002")));
	}

	@Test
	void rejectsInvalidAirportCodesWithOneMessagePerField() throws Exception {
		mvc.perform(get("/api/flights/search").param("origin", "PALMA").param("destination", "MAD")
			.param("date", TOMORROW.toString()))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.title").value("Invalid request"))
			.andExpect(jsonPath("$.errors.origin").value("must be a 3-letter IATA code"));
	}

	@Test
	void rejectsSameOriginAndDestination() throws Exception {
		mvc.perform(get("/api/flights/search").param("origin", "MAD").param("destination", "mad")
			.param("date", TOMORROW.toString()))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.errors.differentAirports").value("origin and destination must be different"));
	}

	@Test
	void unknownFlightReturns404() throws Exception {
		mvc.perform(get("/api/flights/999999")).andExpect(status().isNotFound());
	}
}
