package com.smartcityhub;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkerRepository extends JpaRepository<Worker, Long> {
    List<Worker> findByDepartmentId(Long departmentId);
}
