package com.smartcityhub;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/content-flags")
public class ContentFlagController {

    private final ContentFlagService service;

    public ContentFlagController(ContentFlagService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContentFlag createFlag(@RequestBody Map<String, Object> body) {
        return service.createFlag(body);
    }

    @GetMapping
    public List<ContentFlag> getFlags(
            @RequestParam(required = false) String status) {
        return service.getFlags(status);
    }

    @PutMapping("/{flagId}/status")
    public ContentFlag updateFlagStatus(
            @PathVariable Long flagId,
            @RequestParam String status) {
        return service.updateFlagStatus(flagId, status);
    }
}
