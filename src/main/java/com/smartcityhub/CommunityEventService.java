package com.smartcityhub;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CommunityEventService {

    private final CommunityEventRepository repository;
    private final EventRegistrationRepository registrationRepository;

    public CommunityEventService(CommunityEventRepository repository,
            EventRegistrationRepository registrationRepository) {
        this.repository = repository;
        this.registrationRepository = registrationRepository;
    }

    public List<CommunityEvent> findEvents(String category, LocalDate date,
            String location, Boolean isFree, Integer popularity) {
        List<CommunityEvent> events = repository.findAll();
        List<EventFilterStrategy> strategies = new ArrayList<>();

        if (category != null) {
            strategies.add(new CategoryFilterStrategy(category));
        }
        if (date != null) {
            strategies.add(new DateFilterStrategy(date));
        }
        if (location != null) {
            strategies.add(new LocationFilterStrategy(location));
        }
        if (isFree != null) {
            strategies.add(new FreeEventFilterStrategy(isFree));
        }
        if (popularity != null) {
            strategies.add(new PopularityFilterStrategy(popularity));
        }

        for (EventFilterStrategy strategy : strategies) {
            events = strategy.filter(events);
        }

        return events;
    }

    public CommunityEvent getEventById(Long eventId) {
        return repository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Community event not found: " + eventId));
    }

    public CommunityEvent createEvent(CommunityEvent request) {
        validateEvent(request);

        CommunityEvent event = new CommunityEventBuilder()
                .setEventName(request.getEventName().trim())
                .setCategory(request.getCategory().trim())
                .setDate(request.getDate())
                .setLocation(request.getLocation().trim())
                .setFree(request.isFree())
                .setPopularity(request.getPopularity())
                .build();
        return repository.save(event);
    }

    public CommunityEvent updateEvent(Long eventId, CommunityEvent request) {
        CommunityEvent event = getEventById(eventId);
        validateEvent(request);
        event.setEventName(request.getEventName().trim());
        event.setCategory(request.getCategory().trim());
        event.setDate(request.getDate());
        event.setLocation(request.getLocation().trim());
        event.setFree(request.isFree());
        event.setPopularity(request.getPopularity());
        return repository.save(event);
    }

    public void deleteEvent(Long eventId) {
        getEventById(eventId);
        if (registrationRepository.existsByEventId(eventId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete an event with active registrations");
        }
        repository.deleteById(eventId);
    }

    private void validateEvent(CommunityEvent event) {
        if (event == null
                || event.getEventName() == null || event.getEventName().isBlank()
                || event.getCategory() == null || event.getCategory().isBlank()
                || event.getDate() == null
                || event.getLocation() == null || event.getLocation().isBlank()
                || event.getPopularity() < 0 || event.getPopularity() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event name, category, date, location, and popularity from 0 to 100 are required");
        }
    }
}
