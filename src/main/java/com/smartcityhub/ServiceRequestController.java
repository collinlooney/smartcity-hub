package com.smartcityhub;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/service-requests")
public class ServiceRequestController {

    private final ServiceRequestService service;

    public ServiceRequestController(ServiceRequestService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ServiceRequest submitRequest(@RequestBody ServiceRequest request) {
        return service.createRequest(request);
    }

    @GetMapping
    public List<ServiceRequest> getAllRequests() {
        return service.getAllRequests();
    }

    @GetMapping("/{requestId}")
    public ServiceRequest getRequestById(@PathVariable Long requestId) {
        return service.getRequestById(requestId);
    }

    @PutMapping("/{requestId}/department")
    public ServiceRequest assignDepartment(
            @PathVariable Long requestId,
            @RequestParam String department) {
        return service.assignDepartment(requestId, department);
    }

    @PutMapping("/{requestId}/status")
    public ServiceRequest updateStatus(
            @PathVariable Long requestId,
            @RequestParam String status) {
        return service.updateStatus(requestId, status);
    }
}
