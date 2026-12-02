package dev.adrianmartinez.travel.hotel;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import dev.adrianmartinez.travel.ApiTestSupport;

class HotelSearchTests extends ApiTestSupport {

	@Test
	void findsHotelsIgnoringCaseAndAccentsCheapestFirst() throws Exception {
		hotel("Expensive", "Málaga", 5, "200", 10);
		hotel("Cheap", "Málaga", 3, "90", 10);
		hotel("Elsewhere", "Palma", 3, "50", 10);

		mvc.perform(get("/api/hotels/search").param("city", "MALAGA").param("checkIn", TOMORROW.toString())
			.param("checkOut", TOMORROW.plusDays(2).toString()))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[*].name", contains("Cheap", "Expensive")))
			.andExpect(jsonPath("$[0].nights").value(2))
			.andExpect(jsonPath("$[0].totalPrice").value(180.00));
	}

	@Test
	void leavesOutHotelsWithoutFreeRoomsOnSomeNight() throws Exception {
		Hotel small = hotel("Small", "Palma", 3, "80", 1);
		hotel("Big", "Palma", 3, "120", 20);
		// The only room of "Small" is taken the second night of the stay we search for
		mvc.perform(post("/api/bookings/hotels").contentType(MediaType.APPLICATION_JSON).content("""
				{"hotelId": %d, "holderName": "Ana", "email": "ana@example.com",
				 "checkIn": "%s", "checkOut": "%s", "rooms": 1, "guests": 2}
				""".formatted(small.getId(), TOMORROW.plusDays(1), TOMORROW.plusDays(2))))
			.andExpect(status().isCreated());

		mvc.perform(get("/api/hotels/search").param("city", "Palma").param("checkIn", TOMORROW.toString())
			.param("checkOut", TOMORROW.plusDays(3).toString()))
			.andExpect(jsonPath("$[*].name", contains("Big")));
	}

	@Test
	void rejectsCheckOutBeforeCheckIn() throws Exception {
		mvc.perform(get("/api/hotels/search").param("city", "Palma").param("checkIn", TOMORROW.plusDays(2).toString())
			.param("checkOut", TOMORROW.toString()))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.errors.validStay").exists());
	}
}
