package com.smartcityhub;

import java.time.LocalDate;

public class CommunityEventBuilder {

    private String eventName;
    private String category;
    private LocalDate date;
    private String location;
    private boolean isFree;
    private int popularity;

    public CommunityEventBuilder setEventName(String eventName) {
        this.eventName = eventName;
        return this;
    }

    public CommunityEventBuilder setCategory(String category) {
        this.category = category;
        return this;
    }

    public CommunityEventBuilder setDate(LocalDate date) {
        this.date = date;
        return this;
    }

    public CommunityEventBuilder setLocation(String location) {
        this.location = location;
        return this;
    }

    public CommunityEventBuilder setFree(boolean isFree) {
        this.isFree = isFree;
        return this;
    }

    public CommunityEventBuilder setPopularity(int popularity) {
        this.popularity = popularity;
        return this;
    }

    public CommunityEvent build() {
        return new CommunityEvent(eventName, category, date, location, isFree, popularity);
    }
}
