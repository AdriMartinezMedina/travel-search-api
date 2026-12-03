package dev.adrianmartinez.travel.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;

class DatabaseUrlEnvironmentPostProcessorTests {

	@Test
	void turnsAPlatformUrlIntoJdbcSettings() {
		var jdbc = DatabaseUrlEnvironmentPostProcessor
			.parse("postgresql://app_user:p%40ss+word@ep-cool-1-pooler.eu-central-1.aws.neon.tech/travel"
					+ "?sslmode=require&channel_binding=require");

		assertThat(jdbc.url()).isEqualTo("jdbc:postgresql://ep-cool-1-pooler.eu-central-1.aws.neon.tech/travel"
				+ "?sslmode=require&prepareThreshold=0");
		assertThat(jdbc.username()).isEqualTo("app_user");
		assertThat(jdbc.password()).isEqualTo("p@ss+word");
	}

	@Test
	void keepsThePortAndDefaultsToTls() {
		var jdbc = DatabaseUrlEnvironmentPostProcessor.parse("postgres://u:p@db.example.com:6543/app");

		assertThat(jdbc.url()).isEqualTo("jdbc:postgresql://db.example.com:6543/app?sslmode=require");
	}

	@Test
	void rejectsOtherDatabases() {
		assertThatIllegalArgumentException()
			.isThrownBy(() -> DatabaseUrlEnvironmentPostProcessor.parse("mysql://u:p@host/db"));
	}

	@Test
	void configuresTheDatasourceAndFlywayOnlyWhenAUrlIsGiven() {
		var environment = new StandardEnvironment();
		new DatabaseUrlEnvironmentPostProcessor().postProcessEnvironment(environment, new SpringApplication());
		assertThat(environment.getPropertySources().contains(DatabaseUrlEnvironmentPostProcessor.SOURCE_NAME))
			.isFalse();

		environment.getPropertySources()
			.addFirst(new MapPropertySource("test",
					Map.of("DATABASE_URL", "postgresql://u:p@ep-x-pooler.neon.tech/db", "DATABASE_URL_UNPOOLED",
							"postgresql://u:p@ep-x.neon.tech/db")));
		new DatabaseUrlEnvironmentPostProcessor().postProcessEnvironment(environment, new SpringApplication());

		assertThat(environment.getProperty("spring.datasource.url"))
			.isEqualTo("jdbc:postgresql://ep-x-pooler.neon.tech/db?sslmode=require&prepareThreshold=0");
		assertThat(environment.getProperty("spring.flyway.url"))
			.isEqualTo("jdbc:postgresql://ep-x.neon.tech/db?sslmode=require");
		assertThat(environment.getProperty("spring.flyway.user")).isEqualTo("u");
	}
}
