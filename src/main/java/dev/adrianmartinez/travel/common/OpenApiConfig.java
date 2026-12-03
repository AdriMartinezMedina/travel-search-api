package dev.adrianmartinez.travel.common;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Title and description shown in Swagger UI. */
@Configuration
class OpenApiConfig {

	@Bean
	OpenAPI travelSearchOpenApi() {
		return new OpenAPI().info(new Info()
			.title("Travel Search API")
			.version("1.4.1")
			.description("""
					Search and book flights and hotels.

					1. Search flights (`GET /api/flights/search`) or hotels (`GET /api/hotels/search`).
					2. Book an offer (`POST /api/bookings/flights` or `POST /api/bookings/hotels`).
					3. Check or cancel it with its reference (`/api/bookings/{reference}`).

					The app starts with demo data: flights for the coming weeks between Palma (PMI),
					Madrid (MAD), Barcelona (BCN), Valencia (VLC), Málaga (AGP), London (LHR) and Paris (CDG),
					and hotels in those cities. Airlines and hotels are fictional.""")
			.contact(new Contact().name("Adrián Martínez Medina").url("https://github.com/AdriMartinezMedina"))
			.license(new License().name("MIT")));
	}
}
