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
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import dev.adrianmartinez.travel.booking.BookingRepository;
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

	/** Arbitrary fixed key of the seeding lock (pg_advisory_xact_lock). */
	private static final long SEED_LOCK = 724_310_002L;

	private final FlightRepository flights;

	private final HotelRepository hotels;

	private final BookingRepository bookings;

	private final JdbcTemplate jdbc;

	private final int days;

	DataSeeder(FlightRepository flights, HotelRepository hotels, BookingRepository bookings, JdbcTemplate jdbc,
			@Value("${app.seed.days:60}") int days) {
		this.flights = flights;
		this.hotels = hotels;
		this.bookings = bookings;
		this.jdbc = jdbc;
		this.days = days;
	}

	/**
	 * Fills the window [today, today + days) with flights for the days that have none, and adds the hotels if
	 * there are none. With the in-memory database that means everything on each start; with a shared database
	 * (several instances, data that outlives them) it only adds the days that have come into the window since.
	 */
	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		lockIfShared();
		fill();
	}

	/**
	 * Daily reset of the public demo ({@link DemoResetController}): removes every booking, flight and hotel and
	 * creates the demo data again, in one transaction, so visitors' changes do not pile up.
	 *
	 * @return number of flights created
	 */
	@Transactional
	public int reset() {
		lockIfShared();
		// Bookings first: they point to flights and hotels
		bookings.deleteAllInBatch();
		flights.deleteAllInBatch();
		hotels.deleteAllInBatch();
		return fill();
	}

	private int fill() {
		if (hotels.count() == 0) {
			hotels.saveAll(createHotels());
		}
		LocalDate today = LocalDate.now();
		List<Flight> created = new ArrayList<>();
		for (int d = 0; d < days; d++) {
			LocalDate date = today.plusDays(d);
			if (!flights.existsByDepartureTimeGreaterThanEqualAndDepartureTimeLessThan(date.atStartOfDay(),
					date.plusDays(1).atStartOfDay())) {
				created.addAll(createFlights(date, d));
			}
		}
		flights.saveAll(created);
		log.info("Demo data ready: {} new flights for the next {} days, {} hotels", created.size(), days,
				hotels.count());
		return created.size();
	}

	/**
	 * On PostgreSQL several instances can start at once: a transaction-scoped advisory lock makes them seed one
	 * after the other, so the second one finds the days already filled. Released on commit.
	 */
	private void lockIfShared() {
		boolean postgres = Boolean.TRUE.equals(jdbc.execute((ConnectionCallback<Boolean>) connection -> connection
			.getMetaData()
			.getDatabaseProductName()
			.equalsIgnoreCase("PostgreSQL")));
		if (postgres) {
			jdbc.execute("select pg_advisory_xact_lock(" + SEED_LOCK + ")");
		}
	}

	private List<Flight> createFlights(LocalDate date, int daysAhead) {
		List<Flight> result = new ArrayList<>();
		for (Route route : ROUTES) {
			for (Route leg : List.of(route, new Route(route.to(), route.from(), route.minutes(), route.basePrice()))) {
				Random random = new Random((leg.from() + leg.to()).hashCode() * 31L + date.toEpochDay());
				int flightsThatDay = 2 + random.nextInt(3);
				for (int i = 0; i < flightsThatDay; i++) {
					result.add(createFlight(leg, date, i, flightsThatDay, random, daysAhead));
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
