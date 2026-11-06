package com.smartcityhub;

import java.util.List;

public class PopularityFilterStrategy implements EventFilterStrategy {

    private final int minimumPopularity;

    public PopularityFilterStrategy(int minimumPopularity) {
        this.minimumPopularity = minimumPopularity;
    }

    @Override
    public List<CommunityEvent> filter(List<CommunityEvent> events) {
        return events.stream()
                .filter(event -> event.getPopularity() >= minimumPopularity)
                .toList();
    }
}
