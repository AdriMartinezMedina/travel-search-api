package dev.adrianmartinez.travel;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import dev.adrianmartinez.travel.flight.Flight;
import dev.adrianmartinez.travel.flight.FlightRepository;
import dev.adrianmartinez.travel.hotel.Hotel;
import dev.adrianmartinez.travel.hotel.HotelRepository;

/**
 * Starts the whole application with an empty database (demo data is disabled in tests).
 * Each test creates the data it needs and everything is rolled back afterwards.
 */
@SpringBootTest(properties = "app.seed.enabled=false")
@Transactional
public abstract class ApiTestSupport {

	protected static final LocalDate TOMORROW = LocalDate.now().plusDays(1);

	@Autowired
	private WebApplicationContext context;

	@Autowired
	protected FlightRepository flights;

	@Autowired
	protected HotelRepository hotels;

	protected MockMvc mvc;

	@BeforeEach
	void setUpMockMvc() {
		mvc = MockMvcBuilders.webAppContextSetup(context).build();
	}

	protected Flight flight(String number, String from, String to, LocalDateTime departure, int minutes, String price,
			int seats) {
		return flights.save(new Flight(number, "Test Air", from, to, departure, departure.plusMinutes(minutes),
				new BigDecimal(price), seats));
	}

	protected Hotel hotel(String name, String city, int stars, String price, int rooms) {
		return hotels.save(new Hotel(name, city, stars, new BigDecimal("8.5"), new BigDecimal(price), rooms, 2));
	}
}
