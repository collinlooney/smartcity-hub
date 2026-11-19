package com.smartcityhub;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Citizen implements Observer {

    private final String citizenId;
    private final List<String> notifications = new ArrayList<>();

    public Citizen(String citizenId) {
        this.citizenId = citizenId;
    }

    @Override
    public void update(String message) {
        notifications.add(message);
    }

    public String getCitizenId() {
        return citizenId;
    }

    public List<String> getNotifications() {
        return Collections.unmodifiableList(notifications);
    }
}
