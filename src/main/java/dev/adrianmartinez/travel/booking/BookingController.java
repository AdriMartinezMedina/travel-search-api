package dev.adrianmartinez.travel.booking;

import java.net.URI;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/bookings")
@Tag(name = "Bookings")
class BookingController {

	private final BookingService service;

	BookingController(BookingService service) {
		this.service = service;
	}

	@PostMapping("/flights")
	@Operation(operationId = "bookFlight", summary = "Book seats on a flight",
			description = "Returns 409 if there are not enough seats left.")
	ResponseEntity<BookingResponse> bookFlight(@Valid @RequestBody FlightBookingRequest request) {
		return created(service.bookFlight(request));
	}

	@PostMapping("/hotels")
	@Operation(operationId = "bookHotel", summary = "Book hotel rooms for some nights",
			description = "Returns 409 if the hotel has no free rooms on any night of the stay.")
	ResponseEntity<BookingResponse> bookHotel(@Valid @RequestBody HotelBookingRequest request) {
		return created(service.bookHotel(request));
	}

	@GetMapping("/{reference}")
	@Operation(operationId = "getBooking", summary = "Get a booking by its reference")
	BookingResponse get(@PathVariable String reference) {
		return service.get(reference);
	}

	@DeleteMapping("/{reference}")
	@Operation(operationId = "cancelBooking", summary = "Cancel a booking",
			description = "The booking is kept with status CANCELLED.")
	BookingResponse cancel(@PathVariable String reference) {
		return service.cancel(reference);
	}

	private static ResponseEntity<BookingResponse> created(BookingResponse booking) {
		return ResponseEntity.created(URI.create("/api/bookings/" + booking.reference())).body(booking);
	}
}
