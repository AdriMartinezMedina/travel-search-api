package dev.adrianmartinez.travel.seed;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import dev.adrianmartinez.travel.flight.Flight;
import dev.adrianmartinez.travel.flight.FlightRepository;
import dev.adrianmartinez.travel.hotel.Hotel;
import dev.adrianmartinez.travel.hotel.HotelRepository;

/**
 * Demo data so the API can be tried straight away: flights for the coming days on several routes
 * and hotels in the same cities. Airlines and hotels are fictional. The data is random but
 * reproducible (fixed seed per route and day), so the same dates always return the same flights.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
class DataSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

	/** Fictional airlines: [IATA-like code, name]. */
	private static final String[][] AIRLINES = { { "XB", "Brisa Airlines" }, { "XS", "Solmar Airways" },
			{ "XA", "Atlántica Jet" }, { "XI", "Isla Air" } };

	private record Route(String from, String to, int minutes, int basePrice) {
	}

	private static final List<Route> ROUTES = List.of(new Route("PMI", "MAD", 75, 59), new Route("PMI", "BCN", 50, 45),
			new Route("PMI", "VLC", 45, 39), new Route("PMI", "AGP", 85, 65), new Route("PMI", "LHR", 140, 89),
			new Route("PMI", "CDG", 115, 85), new Route("MAD", "BCN", 75, 55), new Route("MAD", "AGP", 70, 49),
			new Route("MAD", "LHR", 145, 95), new Route("BCN", "CDG", 110, 79));

	private final FlightRepository flights;

	private final HotelRepository hotels;

	private final int days;

	DataSeeder(FlightRepository flights, HotelRepository hotels, @Value("${app.seed.days:60}") int days) {
		this.flights = flights;
		this.hotels = hotels;
		this.days = days;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (flights.count() > 0) {
			return;
		}
		List<Flight> created = createFlights(LocalDate.now());
		flights.saveAll(created);
		hotels.saveAll(createHotels());
		log.info("Demo data ready: {} flights over the next {} days and {} hotels", created.size(), days,
				hotels.count());
	}

	private List<Flight> createFlights(LocalDate today) {
		List<Flight> result = new ArrayList<>();
		for (Route route : ROUTES) {
			for (Route leg : List.of(route, new Route(route.to(), route.from(), route.minutes(), route.basePrice()))) {
				for (int d = 0; d < days; d++) {
					LocalDate date = today.plusDays(d);
					Random random = new Random((leg.from() + leg.to()).hashCode() * 31L + date.toEpochDay());
					int flightsThatDay = 2 + random.nextInt(3);
					for (int i = 0; i < flightsThatDay; i++) {
						result.add(createFlight(leg, date, i, flightsThatDay, random, d));
					}
				}
			}
		}
		return result;
	}

	private Flight createFlight(Route leg, LocalDate date, int index, int perDay, Random random, int daysAhead) {
		String[] airline = AIRLINES[random.nextInt(AIRLINES.length)];
		// Departures spread through the day, from about 06:30 to 21:30
		int slot = (15 * 60) / perDay;
		int minuteOfDay = 6 * 60 + 30 + index * slot + random.nextInt(Math.max(1, slot - 30));
		LocalDateTime departure = date.atTime(LocalTime.of(minuteOfDay / 60, (minuteOfDay % 60) / 5 * 5));
		LocalDateTime arrival = departure.plusMinutes(leg.minutes() + random.nextInt(4) * 5);

		// Weekends and last-minute flights are more expensive
		double factor = 0.8 + random.nextDouble() * 0.7;
		if (date.getDayOfWeek() == DayOfWeek.FRIDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY) {
			factor *= 1.2;
		}
		if (daysAhead < 7) {
			factor *= 1.35;
		}
		BigDecimal price = BigDecimal.valueOf(leg.basePrice() * factor).setScale(0, RoundingMode.HALF_UP)
			.subtract(BigDecimal.valueOf(0.01))
			.setScale(2, RoundingMode.HALF_UP);

		// A few flights are almost full, to try the "not enough seats" rule
		int seats = random.nextInt(10) == 0 ? 1 + random.nextInt(3) : 8 + random.nextInt(60);
		String number = airline[0] + (1000 + random.nextInt(9000));
		return new Flight(number, airline[1], leg.from(), leg.to(), departure, arrival, price, seats);
	}

	private static List<Hotel> createHotels() {
		return List.of(hotel("Hotel Port Blau", "Palma", 4, "8.7", "135", 40, 3),
				hotel("Casa Llevant Boutique", "Palma", 5, "9.3", "240", 18, 2),
				hotel("Hostal Sa Riera", "Palma", 2, "7.9", "68", 25, 2),
				hotel("Mar i Cel Suites", "Palma", 4, "8.9", "165", 30, 4),
				hotel("Hotel Gran Vía Centro", "Madrid", 4, "8.5", "142", 60, 3),
				hotel("Posada del Retiro", "Madrid", 3, "8.1", "95", 35, 2),
				hotel("Ático Malasaña", "Madrid", 3, "8.8", "110", 12, 2),
				hotel("Hotel Eixample Nou", "Barcelona", 4, "8.6", "155", 50, 3),
				hotel("Barceloneta Beach Rooms", "Barcelona", 3, "8.0", "120", 28, 4),
				hotel("Hotel Ruzafa Jardín", "Valencia", 3, "8.4", "89", 32, 3),
				hotel("Hotel Malagueta Sol", "Málaga", 4, "8.6", "118", 45, 3),
				hotel("Riverside Lodge", "London", 3, "8.2", "175", 40, 2),
				hotel("Hôtel Montmartre Lumière", "Paris", 4, "8.7", "198", 30, 2));
	}

	private static Hotel hotel(String name, String city, int stars, String rating, String price, int rooms,
			int guestsPerRoom) {
		return new Hotel(name, city, stars, new BigDecimal(rating), new BigDecimal(price), rooms, guestsPerRoom);
	}
}
