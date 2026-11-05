package com.smartcityhub;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ServiceRequestService {

    private static final String DEFAULT_STATUS = "SUBMITTED";

    private final ServiceRequestRepository repository;

    public ServiceRequestService(ServiceRequestRepository repository) {
        this.repository = repository;
    }

    public ServiceRequest createRequest(ServiceRequest request) {
        request.setRequestId(null);
        request.setStatus(DEFAULT_STATUS);
        request.setAssignedDepartment(null);
        return repository.save(request);
    }

    public List<ServiceRequest> getAllRequests() {
        return repository.findAll();
    }

    public ServiceRequest getRequestById(Long requestId) {
        return repository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Service request not found: " + requestId));
    }

    public ServiceRequest assignDepartment(Long requestId, String department) {
        ServiceRequest request = getRequestById(requestId);
        request.setAssignedDepartment(department);
        return repository.save(request);
    }

    public ServiceRequest updateStatus(Long requestId, String status) {
        ServiceRequest request = getRequestById(requestId);
        request.setStatus(status);
        return repository.save(request);
    }
}
