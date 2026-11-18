package com.smartcityhub;

public record DepartmentAnalytics(
        Long departmentId,
        String departmentName,
        long workerCount,
        long assignedServiceRequestCount,
        long totalTaskCount,
        long assignedTaskCount,
        long inProgressTaskCount,
        long completedTaskCount) {
}
