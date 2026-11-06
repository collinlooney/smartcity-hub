package com.smartcityhub;

import java.time.LocalDate;
import java.util.List;

public class DateFilterStrategy implements EventFilterStrategy {

    private final LocalDate date;

    public DateFilterStrategy(LocalDate date) {
        this.date = date;
    }

    @Override
    public List<CommunityEvent> filter(List<CommunityEvent> events) {
        return events.stream()
                .filter(event -> date.equals(event.getDate()))
                .toList();
    }
}
