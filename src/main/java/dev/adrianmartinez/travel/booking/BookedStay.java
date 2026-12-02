package dev.adrianmartinez.travel.booking;

import java.time.LocalDate;

/** Rooms taken by a confirmed hotel booking, used to work out availability. */
public record BookedStay(Long hotelId, LocalDate checkIn, LocalDate checkOut, int rooms) {

	/** A guest sleeps the nights from check-in up to (not including) check-out. */
	public boolean includesNight(LocalDate night) {
		return !night.isBefore(checkIn) && night.isBefore(checkOut);
	}
}
