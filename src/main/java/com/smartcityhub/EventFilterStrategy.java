package com.smartcityhub;

import java.util.List;

public interface EventFilterStrategy {

    List<CommunityEvent> filter(List<CommunityEvent> events);
}
