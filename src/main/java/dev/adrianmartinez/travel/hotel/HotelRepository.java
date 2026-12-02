package dev.adrianmartinez.travel.hotel;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface HotelRepository extends JpaRepository<Hotel, Long> {

	List<Hotel> findByCityKey(String cityKey);

	/** Locks the hotel row while a booking checks and takes its rooms, so two bookings cannot overbook it. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select h from Hotel h where h.id = :id")
	Optional<Hotel> findByIdForUpdate(Long id);
}
