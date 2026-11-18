package com.smartcityhub;

import java.util.List;
import java.util.Map;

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
@RequestMapping("/api/tasks")
public class TaskController {

    private final DepartmentTaskService service;

    public TaskController(DepartmentTaskService service) {
        this.service = service;
    }

    @GetMapping
    public List<Task> getTasks(
            @RequestParam(required = false) Long workerId,
            @RequestParam(required = false) Long departmentId) {
        return service.getTasks(workerId, departmentId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Task assignTask(@RequestBody Map<String, Object> body) {
        if (body == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Request body is required");
        }
        Long requestId = readLong(body, "requestId");
        Long workerId = readLong(body, "workerId");
        Object descriptionValue = body.get("description");
        String description = descriptionValue == null ? null : descriptionValue.toString();
        return service.assignTask(requestId, workerId, description);
    }

    @PutMapping("/{taskId}/status")
    public Task updateStatus(
            @PathVariable Long taskId,
            @RequestParam String status) {
        return service.updateTaskStatus(taskId, status);
    }

    private Long readLong(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null) {
            return null;
        }
        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException exception) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid " + key);
        }
    }
}
