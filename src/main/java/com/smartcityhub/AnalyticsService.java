package com.smartcityhub;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AnalyticsService {

    private static final Set<String> COMPLETED_REQUEST_STATUSES =
            Set.of("COMPLETED", "RESOLVED", "CLOSED");

    private final CommunityEventRepository eventRepository;
    private final EventRegistrationRepository eventRegistrationRepository;
    private final ServiceRequestRepository serviceRequestRepository;
    private final DepartmentRepository departmentRepository;
    private final WorkerRepository workerRepository;
    private final TaskRepository taskRepository;

    public AnalyticsService(
            CommunityEventRepository eventRepository,
            EventRegistrationRepository eventRegistrationRepository,
            ServiceRequestRepository serviceRequestRepository,
            DepartmentRepository departmentRepository,
            WorkerRepository workerRepository,
            TaskRepository taskRepository) {
        this.eventRepository = eventRepository;
        this.eventRegistrationRepository = eventRegistrationRepository;
        this.serviceRequestRepository = serviceRequestRepository;
        this.departmentRepository = departmentRepository;
        this.workerRepository = workerRepository;
        this.taskRepository = taskRepository;
    }

    public AnalyticsOverview getOverview() {
        List<CommunityEvent> events = eventRepository.findAll();
        List<ServiceRequest> requests = serviceRequestRepository.findAll();
        List<Task> tasks = taskRepository.findAll();

        long submittedRequests = countRequestStatus(requests, "SUBMITTED");
        long inProgressRequests = countRequestStatus(requests, "IN_PROGRESS");
        long completedRequests = requests.stream()
                .filter(request -> isOneOfStatus(request.getStatus(), COMPLETED_REQUEST_STATUSES))
                .count();
        long assignedRequests = requests.stream()
                .filter(request -> request.getAssignedDepartment() != null
                        && !request.getAssignedDepartment().trim().isEmpty())
                .count();

        long assignedTasks = countTaskStatus(tasks, "ASSIGNED");
        long inProgressTasks = countTaskStatus(tasks, "IN_PROGRESS");
        long completedTasks = countTaskStatus(tasks, "COMPLETED");
        long freeEvents = events.stream().filter(CommunityEvent::isFree).count();

        return new AnalyticsOverview(
                events.size(),
                eventRegistrationRepository.count(),
                requests.size(),
                submittedRequests,
                assignedRequests,
                inProgressRequests,
                completedRequests,
                departmentRepository.count(),
                workerRepository.count(),
                tasks.size(),
                assignedTasks,
                inProgressTasks,
                completedTasks,
                freeEvents,
                events.size() - freeEvents);
    }

    public List<EventAnalytics> getEventAnalytics() {
        List<CommunityEvent> events = eventRepository.findAll();
        List<EventRegistration> registrations = eventRegistrationRepository.findAll();
        Map<Long, Long> registrationCounts = new HashMap<>();

        for (EventRegistration registration : registrations) {
            if (registration.getEventId() != null) {
                registrationCounts.merge(registration.getEventId(), 1L, Long::sum);
            }
        }

        return events.stream()
                .map(event -> new EventAnalytics(
                        event.getEventId(),
                        event.getEventName(),
                        event.getCategory(),
                        registrationCounts.getOrDefault(event.getEventId(), 0L),
                        event.getPopularity()))
                .sorted(Comparator
                        .comparingLong(EventAnalytics::registrationCount)
                        .reversed()
                        .thenComparing(EventAnalytics::eventName,
                                Comparator.nullsLast(String::compareToIgnoreCase)))
                .toList();
    }

    public DepartmentAnalytics getDepartmentReport(Long departmentId) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found: " + departmentId));

        List<Worker> workers = workerRepository.findByDepartmentId(departmentId);
        Set<Long> workerIds = workers.stream()
                .map(Worker::getWorkerId)
                .collect(java.util.stream.Collectors.toSet());
        List<Task> departmentTasks = taskRepository.findAll().stream()
                .filter(task -> task.getWorkerId() != null && workerIds.contains(task.getWorkerId()))
                .toList();

        long assignedRequests = serviceRequestRepository.findAll().stream()
                .filter(request -> departmentNameMatches(
                        request.getAssignedDepartment(), department.getDepartmentName()))
                .count();

        return new DepartmentAnalytics(
                department.getDepartmentId(),
                department.getDepartmentName(),
                workers.size(),
                assignedRequests,
                departmentTasks.size(),
                countTaskStatus(departmentTasks, "ASSIGNED"),
                countTaskStatus(departmentTasks, "IN_PROGRESS"),
                countTaskStatus(departmentTasks, "COMPLETED"));
    }

    public WorkerAnalytics getWorkerReport(Long workerId) {
        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Worker not found: " + workerId));
        List<Task> workerTasks = taskRepository.findByWorkerId(workerId);

        return new WorkerAnalytics(
                worker.getWorkerId(),
                worker.getName(),
                worker.getDepartmentId(),
                workerTasks.size(),
                countTaskStatus(workerTasks, "ASSIGNED"),
                countTaskStatus(workerTasks, "IN_PROGRESS"),
                countTaskStatus(workerTasks, "COMPLETED"));
    }

    private long countRequestStatus(List<ServiceRequest> requests, String status) {
        return requests.stream()
                .filter(request -> statusMatches(request.getStatus(), status))
                .count();
    }

    private long countTaskStatus(List<Task> tasks, String status) {
        return tasks.stream()
                .filter(task -> statusMatches(task.getStatus(), status))
                .count();
    }

    private boolean isOneOfStatus(String status, Set<String> allowedStatuses) {
        if (status == null) {
            return false;
        }
        return allowedStatuses.contains(status.trim().toUpperCase(Locale.ROOT));
    }

    private boolean statusMatches(String actualStatus, String expectedStatus) {
        if (actualStatus == null) {
            return false;
        }
        return actualStatus.trim().equalsIgnoreCase(expectedStatus);
    }

    private boolean departmentNameMatches(String assignedDepartment, String departmentName) {
        if (assignedDepartment == null || departmentName == null) {
            return false;
        }
        return assignedDepartment.trim().equalsIgnoreCase(departmentName.trim());
    }
}
