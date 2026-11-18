package com.smartcityhub;

import java.time.LocalDate;
import java.util.Locale;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ContentFlagService {

    private static final Set<String> SUPPORTED_CONTENT_TYPES =
            Set.of("EVENT", "ANNOUNCEMENT");
    private static final Set<String> SUPPORTED_STATUSES =
            Set.of("OPEN", "RESOLVED", "DISMISSED");

    private final ContentFlagRepository flagRepository;
    private final CommunityEventRepository eventRepository;
    private final AnnouncementRepository announcementRepository;

    public ContentFlagService(
            ContentFlagRepository flagRepository,
            CommunityEventRepository eventRepository,
            AnnouncementRepository announcementRepository) {
        this.flagRepository = flagRepository;
        this.eventRepository = eventRepository;
        this.announcementRepository = announcementRepository;
    }

    public ContentFlag createFlag(Map<String, Object> body) {
        String contentType = readText(body, "contentType");
        if (contentType == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "contentType is required");
        }
        contentType = contentType.toUpperCase(Locale.ROOT);
        if (!SUPPORTED_CONTENT_TYPES.contains(contentType)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid contentType: " + contentType);
        }

        Long contentId = readLong(body, "contentId");
        if (contentId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "contentId is required");
        }

        String citizenId = readText(body, "citizenId");
        if (citizenId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "citizenId is required");
        }

        String reason = readText(body, "reason");
        if (reason == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "reason is required");
        }

        if (contentType.equals("EVENT")) {
            eventRepository.findById(contentId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Community event not found: " + contentId));
        } else {
            announcementRepository.findById(contentId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Announcement not found: " + contentId));
        }

        ContentFlag flag = new ContentFlag();
        flag.setFlagId(null);
        flag.setContentType(contentType);
        flag.setContentId(contentId);
        flag.setCitizenId(citizenId);
        flag.setReason(reason);
        flag.setStatus("OPEN");
        flag.setDateFlagged(LocalDate.now());
        return flagRepository.save(flag);
    }

    public List<ContentFlag> getFlags(String status) {
        if (status == null || status.trim().isEmpty()) {
            return flagRepository.findAll();
        }

        String normalizedStatus = status.trim().toUpperCase(Locale.ROOT);
        if (!SUPPORTED_STATUSES.contains(normalizedStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid flag status: " + status);
        }
        return flagRepository.findByStatus(normalizedStatus);
    }

    public ContentFlag updateFlagStatus(Long flagId, String status) {
        ContentFlag flag = flagRepository.findById(flagId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Content flag not found: " + flagId));

        if (status == null || status.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Flag status is required");
        }

        String normalizedStatus = status.trim().toUpperCase(Locale.ROOT);
        if (!SUPPORTED_STATUSES.contains(normalizedStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid flag status: " + status);
        }

        flag.setStatus(normalizedStatus);
        return flagRepository.save(flag);
    }

    private String readText(Map<String, Object> body, String fieldName) {
        if (body == null || body.get(fieldName) == null) {
            return null;
        }
        String value = body.get(fieldName).toString().trim();
        return value.isEmpty() ? null : value;
    }

    private Long readLong(Map<String, Object> body, String fieldName) {
        if (body == null || body.get(fieldName) == null) {
            return null;
        }
        try {
            return Long.valueOf(body.get(fieldName).toString());
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid " + fieldName);
        }
    }
}
