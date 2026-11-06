package com.smartcityhub;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Long> {

    boolean existsByCitizenIdAndEventId(String citizenId, Long eventId);

    boolean existsByEventId(Long eventId);

    List<EventRegistration> findByCitizenId(String citizenId);
}
