package com.smartcityhub;

import java.util.List;

public class CategoryFilterStrategy implements EventFilterStrategy {

    private final String category;

    public CategoryFilterStrategy(String category) {
        this.category = category;
    }

    @Override
    public List<CommunityEvent> filter(List<CommunityEvent> events) {
        return events.stream()
                .filter(event -> category.equalsIgnoreCase(event.getCategory()))
                .toList();
    }
}
