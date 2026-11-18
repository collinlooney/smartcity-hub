package com.smartcityhub;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentTaskService service;

    public DepartmentController(DepartmentTaskService service) {
        this.service = service;
    }

    @GetMapping
    public List<Department> getAllDepartments() {
        return service.getAllDepartments();
    }

    @GetMapping("/{departmentId}/workers")
    public List<Worker> getWorkers(@PathVariable Long departmentId) {
        return service.getWorkersByDepartment(departmentId);
    }

    @PostMapping("/{departmentId}/workers")
    @ResponseStatus(HttpStatus.CREATED)
    public Worker createWorker(
            @PathVariable Long departmentId,
            @RequestBody Map<String, String> body) {
        return service.createWorker(departmentId, body == null ? null : body.get("name"));
    }
}
