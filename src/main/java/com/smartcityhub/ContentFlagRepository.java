package com.smartcityhub;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ContentFlagRepository extends JpaRepository<ContentFlag, Long> {
    List<ContentFlag> findByStatus(String status);
    List<ContentFlag> findByContentType(String contentType);
    List<ContentFlag> findByContentTypeAndContentId(String contentType, Long contentId);
}
