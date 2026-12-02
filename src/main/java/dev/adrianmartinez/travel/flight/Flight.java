package dev.adrianmartinez.travel.flight;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import dev.adrianmartinez.travel.common.BusinessRuleException;

@Entity
@Table(indexes = @Index(name = "idx_flight_route_departure", columnList = "origin, destination, departureTime"))
public class Flight {

	@Id
	@GeneratedValue
	private Long id;

	@Column(nullable = false, length = 8)
	private String flightNumber;

	@Column(nullable = false)
	private String airline;

	/** IATA airport code, e.g. PMI. */
	@Column(nullable = false, length = 3)
	private String origin;

	@Column(nullable = false, length = 3)
	private String destination;

	@Column(nullable = false)
	private LocalDateTime departureTime;

	@Column(nullable = false)
	private LocalDateTime arrivalTime;

	/** Price per passenger. */
	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal price;

	@Column(nullable = false)
	private int seatsAvailable;

	/** Optimistic locking: two bookings cannot sell the same last seat. */
	@Version
	private long version;

	protected Flight() {
		// for JPA
	}

	public Flight(String flightNumber, String airline, String origin, String destination,
			LocalDateTime departureTime, LocalDateTime arrivalTime, BigDecimal price, int seatsAvailable) {
		this.flightNumber = flightNumber;
		this.airline = airline;
		this.origin = origin;
		this.destination = destination;
		this.departureTime = departureTime;
		this.arrivalTime = arrivalTime;
		this.price = price;
		this.seatsAvailable = seatsAvailable;
	}

	public void reserveSeats(int seats) {
		if (seats > seatsAvailable) {
			throw new BusinessRuleException(
					"Only %d seat(s) left on flight %s".formatted(seatsAvailable, flightNumber));
		}
		seatsAvailable -= seats;
	}

	public void releaseSeats(int seats) {
		seatsAvailable += seats;
	}

	public Duration duration() {
		return Duration.between(departureTime, arrivalTime);
	}

	public Long getId() {
		return id;
	}

	public String getFlightNumber() {
		return flightNumber;
	}

	public String getAirline() {
		return airline;
	}

	public String getOrigin() {
		return origin;
	}

	public String getDestination() {
		return destination;
	}

	public LocalDateTime getDepartureTime() {
		return departureTime;
	}

	public LocalDateTime getArrivalTime() {
		return arrivalTime;
	}

	public BigDecimal getPrice() {
		return price;
	}

	public int getSeatsAvailable() {
		return seatsAvailable;
	}
}
