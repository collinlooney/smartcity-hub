package com.smartcityhub;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AnnouncementService {

    private final AnnouncementRepository repository;

    public AnnouncementService(AnnouncementRepository repository) {
        this.repository = repository;
    }

    public List<Announcement> getAllAnnouncements() {
        return repository.findAllByOrderByDatePostedDesc();
    }

    public Announcement createAnnouncement(Map<String, Object> body) {
        String title = readText(body, "title");
        String message = readText(body, "message");
        validateTitleAndMessage(title, message);

        Announcement announcement = new Announcement();
        announcement.setAnnouncementId(null);
        announcement.setTitle(title);
        announcement.setMessage(message);
        announcement.setDatePosted(LocalDate.now());
        return repository.save(announcement);
    }

    public Announcement updateAnnouncement(Long announcementId, Map<String, Object> body) {
        Announcement announcement = repository.findById(announcementId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Announcement not found: " + announcementId));

        String title = readText(body, "title");
        String message = readText(body, "message");
        validateTitleAndMessage(title, message);

        announcement.setTitle(title);
        announcement.setMessage(message);
        return repository.save(announcement);
    }

    public void deleteAnnouncement(Long announcementId) {
        if (!repository.existsById(announcementId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Announcement not found: " + announcementId);
        }
        repository.deleteById(announcementId);
    }

    private void validateTitleAndMessage(String title, String message) {
        if (title == null || title.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Announcement title is required");
        }
        if (message == null || message.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Announcement message is required");
        }
    }

    private String readText(Map<String, Object> body, String fieldName) {
        if (body == null || body.get(fieldName) == null) {
            return null;
        }
        String value = body.get(fieldName).toString().trim();
        return value.isEmpty() ? null : value;
    }
}
