package com.smartcityhub;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/citizens")
public class CitizenNotificationController {

    private final ServiceRequestService service;

    public CitizenNotificationController(ServiceRequestService service) {
        this.service = service;
    }

    @GetMapping("/{citizenId}/notifications")
    public List<String> getNotifications(@PathVariable String citizenId) {
        return service.getNotifications(citizenId);
    }
}
