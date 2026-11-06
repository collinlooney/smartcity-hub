package com.smartcityhub;

import java.util.List;

public class FreeEventFilterStrategy implements EventFilterStrategy {

    private final boolean free;

    public FreeEventFilterStrategy(boolean free) {
        this.free = free;
    }

    @Override
    public List<CommunityEvent> filter(List<CommunityEvent> events) {
        return events.stream()
                .filter(event -> event.isFree() == free)
                .toList();
    }
}
