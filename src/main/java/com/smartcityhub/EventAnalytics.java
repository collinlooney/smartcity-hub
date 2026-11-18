package com.smartcityhub;

public record EventAnalytics(
        Long eventId,
        String eventName,
        String category,
        long registrationCount,
        int popularity) {
}
