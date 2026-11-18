package com.smartcityhub;

import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DepartmentTaskService {

    private final DepartmentRepository departmentRepository;
    private final WorkerRepository workerRepository;
    private final TaskRepository taskRepository;
    private final ServiceRequestRepository serviceRequestRepository;

    public DepartmentTaskService(
            DepartmentRepository departmentRepository,
            WorkerRepository workerRepository,
            TaskRepository taskRepository,
            ServiceRequestRepository serviceRequestRepository) {
        this.departmentRepository = departmentRepository;
        this.workerRepository = workerRepository;
        this.taskRepository = taskRepository;
        this.serviceRequestRepository = serviceRequestRepository;
    }

    public List<Department> getAllDepartments() {
        return departmentRepository.findAll();
    }

    public Department getDepartment(Long departmentId) {
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found: " + departmentId));
    }

    public List<Worker> getWorkersByDepartment(Long departmentId) {
        getDepartment(departmentId);
        return workerRepository.findByDepartmentId(departmentId);
    }

    public Worker createWorker(Long departmentId, String name) {
        getDepartment(departmentId);
        if (name == null || name.trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Worker name is required");
        }
        return workerRepository.save(new Worker(name.trim(), departmentId));
    }

    public List<Task> getTasks(Long workerId, Long departmentId) {
        if (workerId != null) {
            workerRepository.findById(workerId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Worker not found: " + workerId));
            return taskRepository.findByWorkerId(workerId);
        }
        if (departmentId != null) {
            getDepartment(departmentId);
            return workerRepository.findByDepartmentId(departmentId).stream()
                    .flatMap(worker -> taskRepository.findByWorkerId(worker.getWorkerId()).stream())
                    .toList();
        }
        return taskRepository.findAll();
    }

    public Task assignTask(Long requestId, Long workerId, String description) {
        if (requestId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "requestId is required");
        }
        if (workerId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "workerId is required");
        }
        if (description == null || description.trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description is required");
        }

        ServiceRequest request = serviceRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Service request not found: " + requestId));
        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Worker not found: " + workerId));

        Department workerDepartment = departmentRepository.findById(worker.getDepartmentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Worker department not found: " + worker.getDepartmentId()));

        String assignedDepartment = request.getAssignedDepartment();
        if (assignedDepartment == null || assignedDepartment.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Service request has not been assigned to a department");
        }
        if (!assignedDepartment.trim().equals(workerDepartment.getDepartmentName())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Worker department does not match the service request's assigned department");
        }

        Task task = new Task();
        task.setTaskId(null);
        task.setRequestId(requestId);
        task.setWorkerId(workerId);
        task.setDescription(description.trim());
        task.setStatus("ASSIGNED");
        return taskRepository.save(task);
    }

    public Task updateTaskStatus(Long taskId, String status) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Task not found: " + taskId));
        if (status == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Task status is required");
        }

        String normalizedStatus = status.trim().toUpperCase(Locale.ROOT);
        if (!normalizedStatus.equals("ASSIGNED")
                && !normalizedStatus.equals("IN_PROGRESS")
                && !normalizedStatus.equals("COMPLETED")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid task status: " + status);
        }

        task.setStatus(normalizedStatus);
        return taskRepository.save(task);
    }
}
