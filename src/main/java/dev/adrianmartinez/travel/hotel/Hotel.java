package dev.adrianmartinez.travel.hotel;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.Locale;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(indexes = @Index(name = "idx_hotel_city", columnList = "cityKey"))
public class Hotel {

	@Id
	@GeneratedValue
	private Long id;

	@Column(nullable = false)
	private String name;

	@Column(nullable = false)
	private String city;

	/** City in lower case and without accents, so "malaga" finds "Málaga". */
	@Column(nullable = false)
	private String cityKey;

	/** 1 to 5 stars. */
	@Column(nullable = false)
	private int stars;

	/** Guest rating from 0 to 10. */
	@Column(nullable = false, precision = 3, scale = 1)
	private BigDecimal rating;

	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal pricePerNight;

	/** Rooms of the hotel. Free rooms for some dates = total rooms - rooms booked on those dates. */
	@Column(nullable = false)
	private int totalRooms;

	@Column(nullable = false)
	private int maxGuestsPerRoom;

	protected Hotel() {
		// for JPA
	}

	public Hotel(String name, String city, int stars, BigDecimal rating, BigDecimal pricePerNight, int totalRooms,
			int maxGuestsPerRoom) {
		this.name = name;
		this.city = city;
		this.cityKey = cityKey(city);
		this.stars = stars;
		this.rating = rating;
		this.pricePerNight = pricePerNight;
		this.totalRooms = totalRooms;
		this.maxGuestsPerRoom = maxGuestsPerRoom;
	}

	public static String cityKey(String city) {
		return Normalizer.normalize(city.trim(), Normalizer.Form.NFD)
			.replaceAll("\\p{M}", "")
			.toLowerCase(Locale.ROOT);
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getCity() {
		return city;
	}

	public int getStars() {
		return stars;
	}

	public BigDecimal getRating() {
		return rating;
	}

	public BigDecimal getPricePerNight() {
		return pricePerNight;
	}

	public int getTotalRooms() {
		return totalRooms;
	}

	public int getMaxGuestsPerRoom() {
		return maxGuestsPerRoom;
	}
}
