package dev.adrianmartinez.travel.booking;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BookingRepository extends JpaRepository<Booking, Long> {

	@EntityGraph(attributePaths = { "flight", "hotel" })
	Optional<Booking> findByReference(String reference);

	boolean existsByReference(String reference);

	/** Confirmed hotel bookings that share at least one night with the given stay. */
	@Query("""
			select new dev.adrianmartinez.travel.booking.BookedStay(b.hotel.id, b.checkIn, b.checkOut, b.quantity)
			from Booking b
			where b.hotel.id in :hotelIds
			  and b.status = dev.adrianmartinez.travel.booking.BookingStatus.CONFIRMED
			  and b.checkIn < :checkOut and b.checkOut > :checkIn
			""")
	List<BookedStay> findConfirmedStays(Collection<Long> hotelIds, LocalDate checkIn, LocalDate checkOut);
}
