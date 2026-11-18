package com.smartcityhub;

public record AnalyticsOverview(
        long totalEvents,
        long totalEventRegistrations,
        long totalServiceRequests,
        long submittedServiceRequests,
        long assignedServiceRequests,
        long inProgressServiceRequests,
        long completedServiceRequests,
        long totalDepartments,
        long totalWorkers,
        long totalTasks,
        long assignedTasks,
        long inProgressTasks,
        long completedTasks,
        long freeEvents,
        long paidEvents) {
}
