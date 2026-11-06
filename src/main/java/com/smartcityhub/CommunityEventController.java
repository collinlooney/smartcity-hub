package com.smartcityhub;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events")
public class CommunityEventController {

    private final CommunityEventService service;

    public CommunityEventController(CommunityEventService service) {
        this.service = service;
    }

    @GetMapping
    public List<CommunityEvent> getEvents(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Boolean isFree,
            @RequestParam(required = false) Integer popularity) {
        return service.findEvents(category, date, location, isFree, popularity);
    }

    @GetMapping("/{eventId}")
    public CommunityEvent getEventById(@PathVariable Long eventId) {
        return service.getEventById(eventId);
    }
}
