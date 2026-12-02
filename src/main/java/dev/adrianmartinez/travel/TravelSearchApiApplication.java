package dev.adrianmartinez.travel;

import java.util.Locale;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TravelSearchApiApplication {

	public static void main(String[] args) {
		// The API speaks English whatever the language of the machine (e.g. validation messages)
		Locale.setDefault(Locale.ENGLISH);
		SpringApplication.run(TravelSearchApiApplication.class, args);
	}

}
