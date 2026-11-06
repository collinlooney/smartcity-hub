package com.smartcityhub;

import java.time.LocalDate;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class SmartcityHubApplication {

	public static void main(String[] args) {
		SpringApplication.run(SmartcityHubApplication.class, args);
	}

	@Bean
	CommandLineRunner loadSampleEvents(CommunityEventRepository repository) {
		return args -> {
			if (repository.count() == 0) {
				repository.saveAll(java.util.List.of(
						new CommunityEvent("Downtown Food Pantry Volunteer Day", "Community Service",
								LocalDate.of(2026, 11, 14), "Downtown", true, 82),
						new CommunityEvent("Riverside Community Soccer Tournament", "Sports",
								LocalDate.of(2026, 11, 21), "Riverside Park", true, 91),
						new CommunityEvent("Neighborhood Emergency Preparedness Workshop", "Public Safety",
								LocalDate.of(2026, 11, 18), "Civic Center", true, 76),
						new CommunityEvent("Digital Skills for Everyday Life", "Education",
								LocalDate.of(2026, 11, 25), "Central Library", true, 68),
						new CommunityEvent("Green City Tree Planting Morning", "Environment",
								LocalDate.of(2026, 12, 5), "Oakwood Park", true, 87),
						new CommunityEvent("Heritage Arts and Music Festival", "Cultural Activities",
								LocalDate.of(2026, 12, 12), "Arts District", false, 95)));
			}
		};
	}

}
