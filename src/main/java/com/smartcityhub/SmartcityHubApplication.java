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
						new CommunityEventBuilder().setEventName("Downtown Food Pantry Volunteer Day")
								.setCategory("Community Service").setDate(LocalDate.of(2026, 11, 14))
								.setLocation("Downtown").setFree(true).setPopularity(82).build(),
						new CommunityEventBuilder().setEventName("Riverside Community Soccer Tournament")
								.setCategory("Sports").setDate(LocalDate.of(2026, 11, 21))
								.setLocation("Riverside Park").setFree(true).setPopularity(91).build(),
						new CommunityEventBuilder().setEventName("Neighborhood Emergency Preparedness Workshop")
								.setCategory("Public Safety").setDate(LocalDate.of(2026, 11, 18))
								.setLocation("Civic Center").setFree(true).setPopularity(76).build(),
						new CommunityEventBuilder().setEventName("Digital Skills for Everyday Life")
								.setCategory("Education").setDate(LocalDate.of(2026, 11, 25))
								.setLocation("Central Library").setFree(true).setPopularity(68).build(),
						new CommunityEventBuilder().setEventName("Green City Tree Planting Morning")
								.setCategory("Environment").setDate(LocalDate.of(2026, 12, 5))
								.setLocation("Oakwood Park").setFree(true).setPopularity(87).build(),
						new CommunityEventBuilder().setEventName("Heritage Arts and Music Festival")
								.setCategory("Cultural Activities").setDate(LocalDate.of(2026, 12, 12))
								.setLocation("Arts District").setFree(false).setPopularity(95).build()));
			}
		};
	}

	@Bean
	CommandLineRunner loadDepartmentAndWorkerData(
			DepartmentRepository departmentRepository,
			WorkerRepository workerRepository) {
		return args -> {
			if (departmentRepository.count() == 0) {
				departmentRepository.saveAll(java.util.List.of(
						new Department("Public Works"),
						new Department("Parks and Recreation"),
						new Department("Water Services")));
			}

			if (workerRepository.count() == 0) {
				createWorkers(departmentRepository, workerRepository,
						"Public Works", "Alex Morgan", "Jamie Chen");
				createWorkers(departmentRepository, workerRepository,
						"Parks and Recreation", "Taylor Brooks", "Jordan Lee");
				createWorkers(departmentRepository, workerRepository,
						"Water Services", "Casey Rivera", "Morgan Patel");
			}
		};
	}

	private void createWorkers(
			DepartmentRepository departmentRepository,
			WorkerRepository workerRepository,
			String departmentName,
			String firstWorkerName,
			String secondWorkerName) {
		departmentRepository.findByDepartmentName(departmentName).ifPresent(department -> {
			workerRepository.save(new Worker(firstWorkerName, department.getDepartmentId()));
			workerRepository.save(new Worker(secondWorkerName, department.getDepartmentId()));
		});
	}

	@Bean
	CommandLineRunner loadSampleAnnouncements(AnnouncementRepository announcementRepository) {
		return args -> {
			if (announcementRepository.count() == 0) {
				Announcement cityHallHours = new Announcement();
				cityHallHours.setTitle("City Hall Holiday Hours");
				cityHallHours.setMessage("City Hall will have modified holiday hours. Please check posted public notices.");
				cityHallHours.setDatePosted(LocalDate.now());

				Announcement communityCleanup = new Announcement();
				communityCleanup.setTitle("Community Cleanup This Saturday");
				communityCleanup.setMessage("Join neighbors and city staff for a community cleanup beginning Saturday morning.");
				communityCleanup.setDatePosted(LocalDate.now());

				announcementRepository.saveAll(java.util.List.of(cityHallHours, communityCleanup));
			}
		};
	}

}
