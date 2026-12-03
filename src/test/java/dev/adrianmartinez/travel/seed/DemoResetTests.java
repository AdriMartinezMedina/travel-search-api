package dev.adrianmartinez.travel.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import dev.adrianmartinez.travel.flight.FlightRepository;
import dev.adrianmartinez.travel.hotel.Hotel;
import dev.adrianmartinez.travel.hotel.HotelRepository;

/** Daily reset of the public demo. Each class has its own in-memory database, so the demo data stays here. */
class DemoResetTests {

	@Nested
	@SpringBootTest(properties = { "spring.datasource.url=jdbc:h2:mem:demo-reset;DB_CLOSE_DELAY=-1",
			"app.seed.enabled=true", "app.seed.days=2", "app.demo.reset-token=test-token" })
	class WithToken {

		@Autowired
		private WebApplicationContext context;

		@Autowired
		private HotelRepository hotels;

		@Autowired
		private FlightRepository flights;

		private MockMvc mvc;

		@BeforeEach
		void setUp() {
			mvc = MockMvcBuilders.webAppContextSetup(context).build();
		}

		@Test
		void hidesItselfWithoutTheRightToken() throws Exception {
			mvc.perform(post("/api/demo/reset")).andExpect(status().isNotFound());
			mvc.perform(post("/api/demo/reset").header("x-demo-reset-token", "wrong")).andExpect(status().isNotFound());
		}

		@Test
		void replacesVisitorChangesWithFreshDemoData() throws Exception {
			long demoFlights = flights.count();
			hotels.save(new Hotel("Visitor Hotel", "Palma", 3, new BigDecimal("7.0"), new BigDecimal("50"), 5, 2));

			mvc.perform(post("/api/demo/reset").header("x-demo-reset-token", "test-token"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.flights").value((int) demoFlights));

			assertThat(hotels.count()).isEqualTo(13);
			assertThat(hotels.findAll()).noneMatch(h -> h.getName().equals("Visitor Hotel"));
			assertThat(flights.count()).isEqualTo(demoFlights);
		}
	}

	@Nested
	@SpringBootTest(properties = { "spring.datasource.url=jdbc:h2:mem:demo-reset-off;DB_CLOSE_DELAY=-1",
			"app.seed.enabled=true", "app.seed.days=1" })
	class WithoutToken {

		@Autowired
		private WebApplicationContext context;

		@Test
		void doesNotExist() throws Exception {
			MockMvcBuilders.webAppContextSetup(context)
				.build()
				.perform(post("/api/demo/reset").header("x-demo-reset-token", ""))
				.andExpect(status().isNotFound());
		}
	}
}
