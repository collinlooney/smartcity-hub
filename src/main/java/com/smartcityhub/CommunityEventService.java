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

    public CommunityEventService(CommunityEventRepository repository) {
        this.repository = repository;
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
}
