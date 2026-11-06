package com.smartcityhub;

import java.util.List;

public class LocationFilterStrategy implements EventFilterStrategy {

    private final String location;

    public LocationFilterStrategy(String location) {
        this.location = location;
    }

    @Override
    public List<CommunityEvent> filter(List<CommunityEvent> events) {
        return events.stream()
                .filter(event -> location.equalsIgnoreCase(event.getLocation()))
                .toList();
    }
}
