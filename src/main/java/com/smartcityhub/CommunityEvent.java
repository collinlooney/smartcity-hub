package com.smartcityhub;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class CommunityEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long eventId;

    private String eventName;
    private String category;
    private LocalDate date;
    private String location;
    private boolean isFree;
    private int popularity;

    public CommunityEvent() {
    }

    public CommunityEvent(String eventName, String category, LocalDate date,
            String location, boolean isFree, int popularity) {
        this.eventName = eventName;
        this.category = category;
        this.date = date;
        this.location = location;
        this.isFree = isFree;
        this.popularity = popularity;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getEventName() {
        return eventName;
    }

    public void setEventName(String eventName) {
        this.eventName = eventName;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    @JsonProperty("isFree")
    public boolean isFree() {
        return isFree;
    }

    @JsonProperty("isFree")
    public void setFree(boolean free) {
        isFree = free;
    }

    public int getPopularity() {
        return popularity;
    }

    public void setPopularity(int popularity) {
        this.popularity = popularity;
    }
}
