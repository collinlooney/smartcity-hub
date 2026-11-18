package com.smartcityhub;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public AnalyticsOverview getOverview() {
        return analyticsService.getOverview();
    }

    @GetMapping("/events")
    public List<EventAnalytics> getEventAnalytics() {
        return analyticsService.getEventAnalytics();
    }

    @GetMapping("/departments/{departmentId}")
    public DepartmentAnalytics getDepartmentReport(@PathVariable Long departmentId) {
        return analyticsService.getDepartmentReport(departmentId);
    }

    @GetMapping("/workers/{workerId}")
    public WorkerAnalytics getWorkerReport(@PathVariable Long workerId) {
        return analyticsService.getWorkerReport(workerId);
    }
}
