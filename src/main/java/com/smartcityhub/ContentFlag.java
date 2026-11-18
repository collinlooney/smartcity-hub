package com.smartcityhub;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class ContentFlag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long flagId;

    private String contentType;
    private Long contentId;
    private String citizenId;
    private String reason;
    private String status;
    private LocalDate dateFlagged;

    public ContentFlag() {
    }

    public Long getFlagId() {
        return flagId;
    }

    public void setFlagId(Long flagId) {
        this.flagId = flagId;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public Long getContentId() {
        return contentId;
    }

    public void setContentId(Long contentId) {
        this.contentId = contentId;
    }

    public String getCitizenId() {
        return citizenId;
    }

    public void setCitizenId(String citizenId) {
        this.citizenId = citizenId;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDate getDateFlagged() {
        return dateFlagged;
    }

    public void setDateFlagged(LocalDate dateFlagged) {
        this.dateFlagged = dateFlagged;
    }
}
