package com.smartcityhub;

public record WorkerAnalytics(
        Long workerId,
        String workerName,
        Long departmentId,
        long totalTaskCount,
        long assignedTaskCount,
        long inProgressTaskCount,
        long completedTaskCount) {
}
