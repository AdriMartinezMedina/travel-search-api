package dev.adrianmartinez.travel.flight;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FlightRepository extends JpaRepository<Flight, Long> {

	List<Flight> findByOriginAndDestinationAndDepartureTimeBetweenAndSeatsAvailableGreaterThanEqual(String origin,
			String destination, LocalDateTime from, LocalDateTime to, int seats);
}
