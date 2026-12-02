package dev.adrianmartinez.travel.booking;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

/**
 * Booking references such as {@code TS-7K3QXM}: short, easy to read out over the phone
 * (no 0/O or 1/I) and hard to guess.
 */
@Component
class ReferenceGenerator {

	private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

	private static final int LENGTH = 6;

	private final SecureRandom random = new SecureRandom();

	private final BookingRepository bookings;

	ReferenceGenerator(BookingRepository bookings) {
		this.bookings = bookings;
	}

	String next() {
		String reference;
		do {
			StringBuilder code = new StringBuilder("TS-");
			for (int i = 0; i < LENGTH; i++) {
				code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
			}
			reference = code.toString();
		}
		while (bookings.existsByReference(reference));
		return reference;
	}
}
