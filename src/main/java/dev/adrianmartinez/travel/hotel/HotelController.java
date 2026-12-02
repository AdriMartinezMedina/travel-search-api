package dev.adrianmartinez.travel.hotel;

import java.util.List;

import jakarta.validation.Valid;

import org.springdoc.core.annotations.ParameterObject;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/hotels")
@Tag(name = "Hotels")
class HotelController {

	private final HotelService service;

	HotelController(HotelService service) {
		this.service = service;
	}

	@GetMapping("/search")
	@Operation(operationId = "searchHotels", summary = "Search hotels in a city for some dates",
			description = "Only hotels with enough free rooms on every night of the stay are returned.")
	List<HotelOffer> search(@Valid @ParameterObject HotelSearchRequest request) {
		return service.search(request);
	}

	@GetMapping("/{id}")
	@Operation(operationId = "getHotel", summary = "Get a hotel")
	Hotel get(@PathVariable long id) {
		return service.get(id);
	}
}
