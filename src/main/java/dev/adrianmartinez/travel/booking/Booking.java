package dev.adrianmartinez.travel.booking;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

import dev.adrianmartinez.travel.common.BusinessRuleException;
import dev.adrianmartinez.travel.flight.Flight;
import dev.adrianmartinez.travel.hotel.Hotel;

/** A flight booking (seats on a flight) or a hotel booking (rooms for some nights). */
@Entity
public class Booking {

	@Id
	@GeneratedValue
	private Long id;

	/** Public code the customer uses to check or cancel the booking, e.g. TS-7K3QXM. */
	@Column(nullable = false, unique = true, length = 9)
	private String reference;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private BookingType type;

	@ManyToOne(fetch = FetchType.LAZY)
	private Flight flight;

	@ManyToOne(fetch = FetchType.LAZY)
	private Hotel hotel;

	@Column(nullable = false)
	private String holderName;

	@Column(nullable = false)
	private String email;

	/** Seats (flight) or rooms (hotel). */
	@Column(nullable = false)
	private int quantity;

	private LocalDate checkIn;

	private LocalDate checkOut;

	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal totalPrice;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private BookingStatus status = BookingStatus.CONFIRMED;

	@Column(nullable = false)
	private Instant createdAt = Instant.now();

	private Instant cancelledAt;

	protected Booking() {
		// for JPA
	}

	static Booking forFlight(String reference, Flight flight, String holderName, String email, int seats) {
		Booking booking = new Booking(reference, BookingType.FLIGHT, holderName, email, seats);
		booking.flight = flight;
		booking.totalPrice = flight.getPrice().multiply(BigDecimal.valueOf(seats));
		return booking;
	}

	static Booking forHotel(String reference, Hotel hotel, String holderName, String email, int rooms,
			LocalDate checkIn, LocalDate checkOut) {
		Booking booking = new Booking(reference, BookingType.HOTEL, holderName, email, rooms);
		booking.hotel = hotel;
		booking.checkIn = checkIn;
		booking.checkOut = checkOut;
		long nights = checkIn.until(checkOut).getDays();
		booking.totalPrice = hotel.getPricePerNight().multiply(BigDecimal.valueOf(nights * rooms));
		return booking;
	}

	private Booking(String reference, BookingType type, String holderName, String email, int quantity) {
		this.reference = reference;
		this.type = type;
		this.holderName = holderName;
		this.email = email;
		this.quantity = quantity;
	}

	void cancel() {
		if (status == BookingStatus.CANCELLED) {
			throw new BusinessRuleException("Booking %s is already cancelled".formatted(reference));
		}
		status = BookingStatus.CANCELLED;
		cancelledAt = Instant.now();
	}

	public Long getId() {
		return id;
	}

	public String getReference() {
		return reference;
	}

	public BookingType getType() {
		return type;
	}

	public Flight getFlight() {
		return flight;
	}

	public Hotel getHotel() {
		return hotel;
	}

	public String getHolderName() {
		return holderName;
	}

	public String getEmail() {
		return email;
	}

	public int getQuantity() {
		return quantity;
	}

	public LocalDate getCheckIn() {
		return checkIn;
	}

	public LocalDate getCheckOut() {
		return checkOut;
	}

	public BigDecimal getTotalPrice() {
		return totalPrice;
	}

	public BookingStatus getStatus() {
		return status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getCancelledAt() {
		return cancelledAt;
	}
}
