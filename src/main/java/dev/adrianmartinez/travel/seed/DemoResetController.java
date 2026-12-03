package dev.adrianmartinez.travel.seed;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import dev.adrianmartinez.travel.common.NotFoundException;
import io.swagger.v3.oas.annotations.Hidden;

/**
 * Daily reset of the public demo, called by the scheduled workflow {@code .github/workflows/demo-reset.yml}.
 * It only exists when a token is configured ({@code DEMO_RESET_TOKEN}); otherwise, and with a wrong token, it
 * answers 404 as if there were no such endpoint. Not part of the documented API.
 */
@Hidden
@RestController
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
class DemoResetController {

	private final DataSeeder seeder;

	private final byte[] token;

	DemoResetController(DataSeeder seeder, @Value("${app.demo.reset-token:}") String token) {
		this.seeder = seeder;
		this.token = token.getBytes(StandardCharsets.UTF_8);
	}

	record ResetResponse(Instant resetAt, int flights) {
	}

	@PostMapping("/api/demo/reset")
	ResetResponse reset(@RequestHeader(name = "x-demo-reset-token", required = false) String given) {
		// Constant-time comparison, so response times do not reveal how much of the token was right
		if (token.length == 0 || given == null
				|| !MessageDigest.isEqual(token, given.getBytes(StandardCharsets.UTF_8))) {
			throw new NotFoundException("Not found");
		}
		return new ResetResponse(Instant.now(), seeder.reset());
	}
}
