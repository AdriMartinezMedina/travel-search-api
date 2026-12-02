package dev.adrianmartinez.travel.flight;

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
@RequestMapping("/api/flights")
@Tag(name = "Flights")
class FlightController {

	private final FlightService service;

	FlightController(FlightService service) {
		this.service = service;
	}

	@GetMapping("/search")
	@Operation(operationId = "searchFlights", summary = "Search flights for a route and day",
			description = "Only flights with enough free seats for all passengers are returned.")
	List<FlightOffer> search(@Valid @ParameterObject FlightSearchRequest request) {
		return service.search(request);
	}

	@GetMapping("/{id}")
	@Operation(operationId = "getFlight", summary = "Get a flight")
	FlightOffer get(@PathVariable long id) {
		return FlightOffer.of(service.get(id), 1);
	}
}
