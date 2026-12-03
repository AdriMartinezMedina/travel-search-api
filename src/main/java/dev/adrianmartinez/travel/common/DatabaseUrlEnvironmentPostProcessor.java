package dev.adrianmartinez.travel.common;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;

/**
 * Uses a PostgreSQL database when the platform provides one as a URL, the way Neon, Heroku and most hosts do:
 * {@code DATABASE_URL=postgresql://user:password@host/db?sslmode=require}. Spring needs a JDBC URL with the
 * credentials apart, so this turns one into the other. Without {@code DATABASE_URL} nothing changes and the app
 * keeps its in-memory H2 database.
 * <p>
 * If the platform also gives a direct connection ({@code DATABASE_URL_UNPOOLED}, as Neon does), Flyway uses it:
 * its migration lock is a session lock, which does not work through a pooler in transaction mode.
 * <p>
 * Explicit {@code spring.datasource.*} settings (environment variables or arguments) still win.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor {

	static final String SOURCE_NAME = "databaseUrl";

	@Override
	public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
		String url = environment.getProperty("DATABASE_URL");
		if (url == null || url.isBlank()) {
			return;
		}
		Map<String, Object> props = new LinkedHashMap<>();
		put(props, "spring.datasource", "username", parse(url));
		String unpooled = environment.getProperty("DATABASE_URL_UNPOOLED");
		if (unpooled != null && !unpooled.isBlank()) {
			// Flyway names the user property "user", not "username"
			put(props, "spring.flyway", "user", parse(unpooled));
		}
		var source = new MapPropertySource(SOURCE_NAME, props);
		// Above application.properties, below environment variables and command-line arguments
		var sources = environment.getPropertySources();
		if (sources.contains(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME)) {
			sources.addAfter(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME, source);
		}
		else {
			sources.addFirst(source);
		}
	}

	private static void put(Map<String, Object> props, String prefix, String userKey, Jdbc jdbc) {
		props.put(prefix + ".url", jdbc.url());
		props.put(prefix + "." + userKey, jdbc.username());
		props.put(prefix + ".password", jdbc.password());
	}

	record Jdbc(String url, String username, String password) {
	}

	/** {@code postgres[ql]://user:password@host[:port]/db[?params]} to a JDBC URL plus credentials. */
	static Jdbc parse(String databaseUrl) {
		URI uri = URI.create(databaseUrl.trim());
		String scheme = uri.getScheme();
		if (!"postgres".equals(scheme) && !"postgresql".equals(scheme)) {
			throw new IllegalArgumentException("DATABASE_URL must start with postgres:// or postgresql://");
		}
		String[] userInfo = uri.getRawUserInfo() == null ? new String[0] : uri.getRawUserInfo().split(":", 2);
		String username = userInfo.length > 0 ? decode(userInfo[0]) : null;
		String password = userInfo.length > 1 ? decode(userInfo[1]) : null;

		StringBuilder jdbc = new StringBuilder("jdbc:postgresql://").append(uri.getHost());
		if (uri.getPort() != -1) {
			jdbc.append(':').append(uri.getPort());
		}
		jdbc.append(uri.getRawPath() == null || uri.getRawPath().isEmpty() ? "/" : uri.getRawPath());

		// Only the TLS mode is carried over (libpq options such as channel_binding mean nothing to the JDBC driver)
		String sslMode = "require";
		if (uri.getRawQuery() != null) {
			for (String pair : uri.getRawQuery().split("&")) {
				String[] kv = pair.split("=", 2);
				if (kv.length == 2 && kv[0].equals("sslmode")) {
					sslMode = decode(kv[1]);
				}
			}
		}
		jdbc.append("?sslmode=").append(sslMode);
		// Through a transaction-mode pooler (Neon hosts end in "-pooler") server-side prepared statements can
		// end up on another backend connection, so the driver must not create them
		if (uri.getHost() != null && uri.getHost().contains("-pooler")) {
			jdbc.append("&prepareThreshold=0");
		}
		return new Jdbc(jdbc.toString(), username, password);
	}

	/** Percent-decoding as in a URL, where '+' is a literal plus (URLDecoder would turn it into a space). */
	private static String decode(String value) {
		return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
	}
}
