package com.smartcityhub;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EventRegistrationService {

    private final EventRegistrationRepository registrationRepository;
    private final CommunityEventRepository eventRepository;

    public EventRegistrationService(EventRegistrationRepository registrationRepository,
            CommunityEventRepository eventRepository) {
        this.registrationRepository = registrationRepository;
        this.eventRepository = eventRepository;
    }

    public EventRegistration createRegistration(EventRegistration request) {
        String citizenId = request.getCitizenId();
        Long eventId = request.getEventId();

        if (citizenId == null || citizenId.isBlank() || eventId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "citizenId and eventId are required");
        }

        if (!eventRepository.existsById(eventId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Community event not found: " + eventId);
        }

        if (registrationRepository.existsByCitizenIdAndEventId(citizenId, eventId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Citizen is already registered for this event");
        }

        EventRegistration registration = new EventRegistration();
        registration.setCitizenId(citizenId);
        registration.setEventId(eventId);
        registration.setRegistrationDate(LocalDate.now());
        return registrationRepository.save(registration);
    }

    public List<EventRegistration> getRegistrations(String citizenId) {
        if (citizenId == null || citizenId.isBlank()) {
            return registrationRepository.findAll();
        }
        return registrationRepository.findByCitizenId(citizenId);
    }

    public void cancelRegistration(Long registrationId) {
        if (!registrationRepository.existsById(registrationId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Event registration not found: " + registrationId);
        }
        registrationRepository.deleteById(registrationId);
    }
}
