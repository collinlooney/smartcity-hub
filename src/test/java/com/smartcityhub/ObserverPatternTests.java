package com.smartcityhub;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ObserverPatternTests {

    @Autowired
    private ServiceRequestService service;

    @Test
    void attachedObserverReceivesStatusUpdate() {
        ServiceRequest request = new ServiceRequest();
        request.setRequestId(3L);
        request.setStatus("SUBMITTED");
        Observer observer = mock(Observer.class);
        request.attach(observer);

        request.updateStatus("IN_PROGRESS");

        verify(observer).update("Service request 3 status changed to IN_PROGRESS.");
    }

    @Test
    void detachedObserverDoesNotReceiveFurtherUpdates() {
        ServiceRequest request = new ServiceRequest();
        request.setRequestId(3L);
        request.setStatus("SUBMITTED");
        Observer observer = mock(Observer.class);
        request.attach(observer);
        request.detach(observer);

        request.updateStatus("IN_PROGRESS");

        verify(observer, times(0)).update(
                "Service request 3 status changed to IN_PROGRESS.");
    }

    @Test
    void notificationEndpointReturnsNotificationAfterStatusChange() {
        ServiceRequest request = new ServiceRequest();
        request.setCitizenId("observer-test-citizen");
        request.setIssueType("Streetlight");
        request.setDescription("Streetlight is out.");
        ServiceRequest createdRequest = service.createRequest(request);

        service.updateStatus(createdRequest.getRequestId(), "IN_PROGRESS");

        CitizenNotificationController controller = new CitizenNotificationController(service);
        assertEquals(
                java.util.List.of("Service request " + createdRequest.getRequestId()
                        + " status changed to IN_PROGRESS."),
                controller.getNotifications("observer-test-citizen"));
        assertEquals("IN_PROGRESS",
                service.getRequestById(createdRequest.getRequestId()).getStatus());
    }
}
