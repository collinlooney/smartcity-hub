const apiUrl = "/api/service-requests";
const messageElement = document.querySelector("#message");

function showMessage(text, type) {
    messageElement.textContent = text;
    messageElement.className = `message ${type}`;
}

async function getErrorMessage(response) {
    const responseText = await response.text();

    if (!responseText) {
        return `Request failed (${response.status}).`;
    }

    try {
        const error = JSON.parse(responseText);
        return error.message || `Request failed (${response.status}).`;
    } catch (error) {
        return responseText;
    }
}

async function sendRequest(url, options) {
    const response = await fetch(url, options);

    if (!response.ok) {
        const error = new Error(await getErrorMessage(response));
        error.status = response.status;
        throw error;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

function requestDetails(request) {
    const details = document.createDocumentFragment();
    const fields = [
        ["Request ID", request.requestId],
        ["Issue", request.issueType],
        ["Description", request.description],
        ["Status", request.status],
        ["Assigned department", request.assignedDepartment || "Not assigned"]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const labelElement = document.createElement("strong");
        labelElement.textContent = `${label}: `;
        paragraph.append(labelElement, document.createTextNode(value));
        details.appendChild(paragraph);
    });

    return details;
}

document.querySelector("#submit-request-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const form = event.target;
    const request = {
        citizenId: form.citizenId.value.trim(),
        issueType: form.issueType.value.trim(),
        description: form.description.value.trim()
    };

    try {
        const createdRequest = await sendRequest(apiUrl, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(request)
        });
        form.reset();
        showMessage(`Request ${createdRequest.requestId} submitted successfully.`, "success");
        await refreshOverviewAnalytics();
    } catch (error) {
        showMessage(error.message, "error");
    }
});

document.querySelector("#track-request-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const requestId = document.querySelector("#track-request-id").value;
    const trackedRequestElement = document.querySelector("#tracked-request");

    try {
        const request = await sendRequest(`${apiUrl}/${requestId}`, {method: "GET"});
        trackedRequestElement.replaceChildren(requestDetails(request));
        showMessage(`Request ${requestId} loaded.`, "success");
    } catch (error) {
        trackedRequestElement.textContent = "";
        showMessage(error.message, "error");
    }
});

const viewNotificationsButton = document.querySelector("#view-notifications");

function formatServiceRequestNotification(notification) {
    if (typeof notification !== "string") {
        return notification;
    }

    const match = /^Service request (\d+) status changed to ([A-Z][A-Z0-9_]*)\.$/
        .exec(notification);
    if (!match) {
        return notification;
    }

    const status = match[2]
        .split("_")
        .map((word) => `${word.charAt(0)}${word.slice(1).toLowerCase()}`)
        .join(" ");
    return `Service Request ${match[1]}: Status is now "${status}"`;
}

viewNotificationsButton.addEventListener("click", async () => {
    const citizenId = document.querySelector("#notifications-citizen-id").value.trim();
    const notificationsList = document.querySelector("#notifications-list");
    const notificationsMessage = document.querySelector("#notifications-message");

    if (!citizenId) {
        notificationsList.replaceChildren();
        notificationsMessage.textContent = "Enter your Citizen ID to view notifications.";
        showMessage("Enter your Citizen ID to view notifications.", "error");
        return;
    }

    notificationsMessage.textContent = "Loading notifications...";
    notificationsList.replaceChildren();

    try {
        const notifications = await sendRequest(
            `/api/citizens/${encodeURIComponent(citizenId)}/notifications`,
            {method: "GET"}
        );
        notificationsMessage.textContent = "";

        if (notifications.length === 0) {
            notificationsMessage.textContent = "No service request notifications.";
            return;
        }

        notifications.forEach((notification) => {
            const item = document.createElement("li");
            item.textContent = formatServiceRequestNotification(notification);
            notificationsList.appendChild(item);
        });
    } catch (error) {
        notificationsMessage.textContent = "Unable to load notifications.";
        showMessage(error.message, "error");
    }
});

async function loadRequests() {
    const tableBody = document.querySelector("#requests-table-body");
    showTableMessage(tableBody, "Loading...");

    try {
        const requests = await sendRequest(apiUrl, {method: "GET"});
        tableBody.replaceChildren();

        if (requests.length === 0) {
            showTableMessage(tableBody, "No service requests found.");
            return;
        }

        requests.forEach((request) => {
            const row = document.createElement("tr");
            const values = [
                request.requestId,
                request.citizenId,
                request.issueType,
                request.description,
                request.status,
                request.assignedDepartment || "Not assigned"
            ];

            values.forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const assignCell = document.createElement("td");
            const departmentInput = document.createElement("input");
            departmentInput.type = "text";
            departmentInput.setAttribute(
                "aria-label",
                `Department for request ${request.requestId}`
            );
            departmentInput.placeholder = "Department";

            const assignButton = document.createElement("button");
            assignButton.type = "button";
            assignButton.textContent = "Assign";
            assignCell.append(departmentInput, assignButton);
            row.appendChild(assignCell);

            assignButton.addEventListener("click", async () => {
                const department = departmentInput.value.trim();

                if (!department) {
                    showMessage("Enter a department before assigning the request.", "error");
                    return;
                }

                try {
                    await sendRequest(
                        `${apiUrl}/${request.requestId}/department?department=${encodeURIComponent(department)}`,
                        {method: "PUT"}
                    );
                    showMessage(`Request ${request.requestId} assigned to ${department}.`, "success");
                    await loadRequests();
                    await loadManagerDepartmentData();
                    await refreshOverviewAnalytics();
                    await loadDepartmentReport();
                } catch (error) {
                    showMessage(error.message, "error");
                }
            });

            tableBody.appendChild(row);
        });
    } catch (error) {
        showTableMessage(tableBody, "Unable to load requests.");
        showMessage(error.message, "error");
    }
}

function showTableMessage(tableBody, message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.textContent = message;
    row.appendChild(cell);
    tableBody.replaceChildren(row);
}

document.querySelector("#refresh-requests").addEventListener("click", loadRequests);

document.querySelector("#status-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const requestId = document.querySelector("#status-request-id").value;
    const status = document.querySelector("#status").value;

    try {
        await sendRequest(
            `${apiUrl}/${requestId}/status?status=${encodeURIComponent(status)}`,
            {method: "PUT"}
        );
        showMessage(`Request ${requestId} status updated to ${status}.`, "success");
        await loadRequests();
        await loadManagerDepartmentData();
        await refreshOverviewAnalytics();
        await loadDepartmentReport();
    } catch (error) {
        showMessage(error.message, "error");
    }
});

let editingEventId = null;

function adminEventFormValues() {
    const form = document.querySelector("#admin-event-form");
    return {
        eventName: form.elements.eventName.value.trim(),
        category: form.elements.category.value,
        date: form.elements.date.value,
        location: form.elements.location.value.trim(),
        isFree: form.elements.isFree.value === "true",
        popularity: Number(form.elements.popularity.value)
    };
}

function validateAdminEvent(event) {
    if (!event.eventName || !event.category || !event.date || !event.location) {
        return "Enter an event name, category, date, and location.";
    }
    if (!Number.isInteger(event.popularity) || event.popularity < 0 || event.popularity > 100) {
        return "Popularity must be a whole number from 0 to 100.";
    }
    return "";
}

function showAdminEventsMessage(message) {
    document.querySelector("#admin-events-message").textContent = message;
}

function adminEventRow(event) {
    const row = document.createElement("tr");
    const values = [
        event.eventId,
        event.eventName,
        event.category,
        event.date,
        event.location,
        event.isFree ? "Free" : "Paid",
        event.popularity
    ];

    values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.appendChild(cell);
    });

    const actionsCell = document.createElement("td");
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => beginEditEvent(event));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteEvent(event.eventId));

    actionsCell.append(editButton, deleteButton);
    row.appendChild(actionsCell);
    return row;
}

function showAdminEventsTableMessage(message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.textContent = message;
    row.appendChild(cell);
    document.querySelector("#admin-events-table-body").replaceChildren(row);
}

async function loadAdminEvents() {
    const tableBody = document.querySelector("#admin-events-table-body");
    showAdminEventsTableMessage("Loading community events...");

    try {
        const events = await sendRequest("/api/events", {method: "GET"});
        tableBody.replaceChildren();

        if (events.length === 0) {
            showAdminEventsTableMessage("No community events found.");
            return;
        }

        events.forEach((event) => {
            tableBody.appendChild(adminEventRow(event));
        });
    } catch (error) {
        showAdminEventsTableMessage("Unable to load community events.");
        showMessage(error.message, "error");
    }
}

function resetAdminEventForm() {
    document.querySelector("#admin-event-form").reset();
    document.querySelector("#event-form-heading").textContent = "Create Community Event";
    document.querySelector("#save-event").textContent = "Create Event";
    document.querySelector("#cancel-event-edit").hidden = true;
    editingEventId = null;
}

function beginEditEvent(event) {
    const form = document.querySelector("#admin-event-form");
    form.elements.eventName.value = event.eventName;
    form.elements.category.value = event.category;
    form.elements.date.value = event.date;
    form.elements.location.value = event.location;
    form.elements.isFree.value = String(event.isFree);
    form.elements.popularity.value = event.popularity;
    document.querySelector("#event-form-heading").textContent = "Edit Community Event";
    document.querySelector("#save-event").textContent = "Save Changes";
    document.querySelector("#cancel-event-edit").hidden = false;
    editingEventId = event.eventId;
    form.scrollIntoView({behavior: "smooth", block: "start"});
}

async function saveAdminEvent(event) {
    event.preventDefault();
    const eventData = adminEventFormValues();
    const validationMessage = validateAdminEvent(eventData);

    if (validationMessage) {
        showMessage(validationMessage, "error");
        return;
    }

    const editing = editingEventId !== null;
    const url = editing ? `/api/events/${editingEventId}` : "/api/events";
    const method = editing ? "PUT" : "POST";

    try {
        await sendRequest(url, {
            method,
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(eventData)
        });
        showMessage(editing ? "Community event updated." : "Community event created.", "success");
        resetAdminEventForm();
        await loadAdminEvents();
        await loadEvents();
        await refreshOverviewAnalytics();
        await loadEventEngagement();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

function cancelEventEdit() {
    resetAdminEventForm();
    showAdminEventsMessage("");
}

async function deleteEvent(eventId) {
    if (!window.confirm("Are you sure you want to delete this event?")) {
        return;
    }

    try {
        await sendRequest(`/api/events/${eventId}`, {method: "DELETE"});
        showMessage("Community event deleted.", "success");
        if (editingEventId === eventId) {
            resetAdminEventForm();
        }
        await loadAdminEvents();
        await loadEvents();
    } catch (error) {
        if (error.status === 409) {
            showMessage(
                "This event cannot be deleted because citizens are currently registered for it.",
                "error"
            );
        } else if (error.status === 404) {
            showMessage("This event no longer exists.", "error");
            await loadAdminEvents();
            await loadEvents();
        } else {
            showMessage(error.message, "error");
        }
    }
}

document.querySelector("#refresh-events").addEventListener("click", loadAdminEvents);
document.querySelector("#admin-event-form").addEventListener("submit", saveAdminEvent);
document.querySelector("#cancel-event-edit").addEventListener("click", cancelEventEdit);

function eventDetails(event) {
    const details = document.createDocumentFragment();
    const fields = [
        ["Category", event.category],
        ["Date", event.date],
        ["Location", event.location],
        ["Admission", event.isFree ? "Free" : "Paid"],
        ["Popularity", event.popularity]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const labelElement = document.createElement("strong");
        labelElement.textContent = `${label}: `;
        paragraph.append(labelElement, document.createTextNode(String(value)));
        details.appendChild(paragraph);
    });

    return details;
}

function eventCard(event) {
    const card = document.createElement("article");
    card.className = "event-card";

    const heading = document.createElement("h3");
    heading.textContent = String(event.eventName);
    card.appendChild(heading);
    card.appendChild(eventDetails(event));

    const registerButton = document.createElement("button");
    registerButton.type = "button";
    registerButton.textContent = "Register";
    registerButton.addEventListener("click", () => registerForEvent(event.eventId));
    card.appendChild(registerButton);

    const reasonLabel = document.createElement("label");
    reasonLabel.textContent = "Flag reason";
    const reasonInput = document.createElement("input");
    reasonInput.type = "text";
    reasonInput.placeholder = "Describe the issue";

    const flagButton = document.createElement("button");
    flagButton.type = "button";
    flagButton.className = "secondary-button";
    flagButton.textContent = "Flag Content";
    flagButton.addEventListener("click", async () => {
        await flagEventContent(event.eventId, reasonInput.value);
    });

    card.append(reasonLabel, reasonInput, flagButton);
    return card;
}

function citizenIdValue() {
    return document.querySelector("#event-citizen-id").value.trim();
}

async function flagEventContent(eventId, reason) {
    const citizenId = citizenIdValue();
    if (!citizenId) {
        showMessage("Enter your Citizen ID before flagging an event.", "error");
        return;
    }
    if (!reason || !reason.trim()) {
        showMessage("Enter a reason before flagging the event.", "error");
        return;
    }

    try {
        await sendRequest("/api/content-flags", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                contentType: "EVENT",
                contentId: eventId,
                citizenId,
                reason: reason.trim()
            })
        });
        showMessage("Event content has been flagged for review.", "success");
        await loadOpenFlags();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

async function registerForEvent(eventId) {
    const citizenId = citizenIdValue();

    if (!citizenId) {
        showMessage("Enter your Citizen ID before registering for an event.", "error");
        return;
    }

    try {
        await sendRequest("/api/event-registrations", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({citizenId, eventId})
        });
        showMessage("You are registered for this community event.", "success");
        await loadRegistrations();
        await refreshOverviewAnalytics();
        await loadEventEngagement();
    } catch (error) {
        if (error.status === 409) {
            showMessage("You are already registered for this event.", "error");
        } else {
            showMessage(error.message, "error");
        }
    }
}

function formatEventDate(dateValue) {
    if (!dateValue) {
        return "Unavailable";
    }

    const [year, month, day] = dateValue.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

function registrationItem(registration, event) {
    const item = document.createElement("article");
    item.className = "registration-item";

    const details = document.createElement("div");
    const heading = document.createElement("h4");
    heading.textContent = event ? String(event.eventName) : "Event details unavailable";
    details.appendChild(heading);

    const fields = event
        ? [
            ["Category", event.category],
            ["Event Date", formatEventDate(event.date)],
            ["Location", event.location],
            ["Admission", event.isFree ? "Free" : "Paid"],
            ["Popularity", event.popularity],
            ["Registered", formatEventDate(registration.registrationDate)]
        ]
        : [["Registered", formatEventDate(registration.registrationDate)]];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const labelElement = document.createElement("strong");
        labelElement.textContent = `${label}: `;
        paragraph.append(labelElement, document.createTextNode(String(value)));
        details.appendChild(paragraph);
    });

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "secondary-button";
    cancelButton.textContent = "Cancel Registration";
    cancelButton.addEventListener(
        "click",
        () => cancelRegistration(registration.registrationId)
    );

    item.append(details, cancelButton);
    return item;
}

async function loadRegistrations() {
    const registrationsList = document.querySelector("#registrations-list");
    const registrationsMessage = document.querySelector("#registrations-message");
    const citizenId = citizenIdValue();

    if (!citizenId) {
        registrationsList.replaceChildren();
        registrationsMessage.textContent = "Enter your Citizen ID to view registrations.";
        return;
    }

    registrationsMessage.textContent = "Loading registrations...";
    registrationsList.replaceChildren();

    try {
        const query = new URLSearchParams({citizenId});
        const registrations = await sendRequest(
            `/api/event-registrations?${query.toString()}`,
            {method: "GET"}
        );
        registrationsMessage.textContent = "";

        if (registrations.length === 0) {
            registrationsMessage.textContent = "No event registrations found.";
            return;
        }

        const registrationsWithEvents = await Promise.all(
            registrations.map(async (registration) => {
                try {
                    const event = await sendRequest(
                        `/api/events/${registration.eventId}`,
                        {method: "GET"}
                    );
                    return {registration, event};
                } catch (error) {
                    return {registration, event: null};
                }
            })
        );

        registrationsWithEvents.forEach(({registration, event}) => {
            registrationsList.appendChild(registrationItem(registration, event));
        });
    } catch (error) {
        registrationsMessage.textContent = "Unable to load event registrations.";
        showMessage(error.message, "error");
    }
}

async function cancelRegistration(registrationId) {
    try {
        await sendRequest(
            `/api/event-registrations/${registrationId}`,
            {method: "DELETE"}
        );
        showMessage("Event registration cancelled.", "success");
        await loadRegistrations();
        await refreshOverviewAnalytics();
        await loadEventEngagement();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

async function loadEvents() {
    const eventList = document.querySelector("#events-list");
    const eventsMessage = document.querySelector("#events-message");
    const form = document.querySelector("#event-filter-form");
    const query = new URLSearchParams();

    ["category", "date", "location", "isFree", "popularity"].forEach((name) => {
        const value = form.elements[name].value.trim();
        if (value) {
            query.set(name, value);
        }
    });

    const queryString = query.toString();
    const url = queryString ? `/api/events?${queryString}` : "/api/events";
    eventList.replaceChildren();
    eventsMessage.textContent = "Loading community events...";

    try {
        const events = await sendRequest(url, {method: "GET"});
        eventsMessage.textContent = "";

        if (events.length === 0) {
            eventsMessage.textContent = "No community events match the selected filters.";
            return;
        }

        events.forEach((event) => {
            eventList.appendChild(eventCard(event));
        });
    } catch (error) {
        eventsMessage.textContent = "Unable to load community events. Please try again.";
        showMessage(error.message, "error");
    }
}

document.querySelector("#event-filter-form").addEventListener("submit", (event) => {
    event.preventDefault();
    loadEvents();
});

document.querySelector("#clear-event-filters").addEventListener("click", () => {
    document.querySelector("#event-filter-form").reset();
    loadEvents();
});

document.querySelector("#view-registrations").addEventListener("click", loadRegistrations);

loadEvents();
loadAdminEvents();

let managerDepartmentWorkers = [];

function setDepartmentMessage(elementId, text, type) {
    const element = document.querySelector(elementId);
    element.textContent = text;
    element.className = `department-message ${type || ""}`.trim();
}

async function loadDepartments() {
    try {
        const departments = await sendRequest("/api/departments", {method: "GET"});
        const managerDepartment = document.querySelector("#manager-department");
        const workerDepartment = document.querySelector("#worker-department");

        [managerDepartment, workerDepartment].forEach((select) => {
            select.replaceChildren();
            const placeholder = document.createElement("option");
            placeholder.value = "";
            placeholder.textContent = "Select a department";
            select.appendChild(placeholder);

            departments.forEach((department) => {
                const option = document.createElement("option");
                option.value = String(department.departmentId);
                option.textContent = department.departmentName;
                option.dataset.departmentName = department.departmentName;
                select.appendChild(option);
            });
        });
    } catch (error) {
        setDepartmentMessage(
            "#department-manager-message",
            "Unable to load departments.",
            "error"
        );
        showMessage(error.message, "error");
    }
}

async function loadManagerDepartmentData() {
    const departmentSelect = document.querySelector("#manager-department");
    const departmentId = departmentSelect.value;
    const requestTable = document.querySelector("#manager-requests-table-body");
    const taskTable = document.querySelector("#department-tasks-table-body");
    const workerSelect = document.querySelector("#manager-worker");
    const requestSelect = document.querySelector("#manager-request");

    if (!departmentId) {
        showDepartmentTableMessage(requestTable, 4, "Select a department to view service requests.");
        showDepartmentTableMessage(taskTable, 5, "Select a department to view tasks.");
        workerSelect.replaceChildren(createSelectPlaceholder("Select a worker"));
        requestSelect.replaceChildren(createSelectPlaceholder("Select a service request"));
        managerDepartmentWorkers = [];
        return;
    }

    const selectedOption = departmentSelect.options[departmentSelect.selectedIndex];
    const departmentName = selectedOption.dataset.departmentName;

    showDepartmentTableMessage(requestTable, 4, "Loading service requests...");
    showDepartmentTableMessage(taskTable, 5, "Loading tasks...");

    try {
        const [workers, requests, tasks] = await Promise.all([
            sendRequest(`/api/departments/${departmentId}/workers`, {method: "GET"}),
            sendRequest("/api/service-requests", {method: "GET"}),
            sendRequest(`/api/tasks?departmentId=${departmentId}`, {method: "GET"})
        ]);

        managerDepartmentWorkers = workers;
        populateWorkerSelect(workerSelect, workers);

        const assignedRequests = requests.filter(
            (request) => request.assignedDepartment === departmentName
        );
        populateManagerRequestSelect(requestSelect, assignedRequests);
        renderManagerRequests(requestTable, assignedRequests);
        renderDepartmentTasks(taskTable, tasks, workers);
    } catch (error) {
        showDepartmentTableMessage(requestTable, 4, "Unable to load service requests.");
        showDepartmentTableMessage(taskTable, 5, "Unable to load tasks.");
        setDepartmentMessage(
            "#department-manager-message",
            "Unable to load Department Manager data.",
            "error"
        );
        showMessage(error.message, "error");
    }
}

function createSelectPlaceholder(text) {
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = text;
    return placeholder;
}

function populateWorkerSelect(select, workers) {
    select.replaceChildren(createSelectPlaceholder("Select a worker"));
    workers.forEach((worker) => {
        const option = document.createElement("option");
        option.value = String(worker.workerId);
        option.textContent = `${worker.name} (ID ${worker.workerId})`;
        select.appendChild(option);
    });
}

function populateManagerRequestSelect(select, requests) {
    select.replaceChildren(createSelectPlaceholder("Select a service request"));
    requests.forEach((request) => {
        const option = document.createElement("option");
        option.value = String(request.requestId);
        option.textContent =
            `Request ${request.requestId} - ${request.issueType} - ${request.status}`;
        select.appendChild(option);
    });
}

function showDepartmentTableMessage(tableBody, columnCount, message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = columnCount;
    cell.textContent = message;
    row.appendChild(cell);
    tableBody.replaceChildren(row);
}

function renderManagerRequests(tableBody, requests) {
    tableBody.replaceChildren();
    if (requests.length === 0) {
        showDepartmentTableMessage(
            tableBody,
            4,
            "No service requests are assigned to this department."
        );
        return;
    }

    requests.forEach((request) => {
        const row = document.createElement("tr");
        [
            request.requestId,
            request.issueType,
            request.description,
            request.status
        ].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = String(value);
            row.appendChild(cell);
        });
        tableBody.appendChild(row);
    });
}

function renderDepartmentTasks(tableBody, tasks, workers) {
    tableBody.replaceChildren();
    if (tasks.length === 0) {
        showDepartmentTableMessage(tableBody, 5, "No tasks found for this department.");
        return;
    }

    const workerNames = new Map(
        workers.map((worker) => [worker.workerId, worker.name])
    );

    tasks.forEach((task) => {
        const row = document.createElement("tr");
        [
            task.taskId,
            task.requestId,
            workerNames.get(task.workerId) || `Worker ID ${task.workerId}`,
            task.description,
            task.status
        ].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = String(value);
            row.appendChild(cell);
        });
        tableBody.appendChild(row);
    });
}

document.querySelector("#manager-department").addEventListener("change", async () => {
    setDepartmentMessage("#department-manager-message", "", "");
    await loadManagerDepartmentData();
    await loadDepartmentReport();
});

document.querySelector("#assign-task-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const requestId = document.querySelector("#manager-request").value;
    const workerId = document.querySelector("#manager-worker").value;
    const description = document.querySelector("#task-description").value.trim();

    if (!requestId || !workerId) {
        setDepartmentMessage(
            "#department-manager-message",
            "Select a service request and worker before assigning the task.",
            "error"
        );
        return;
    }
    if (!description) {
        setDepartmentMessage(
            "#department-manager-message",
            "Enter a task description.",
            "error"
        );
        return;
    }

    try {
        await sendRequest("/api/tasks", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                requestId: Number(requestId),
                workerId: Number(workerId),
                description
            })
        });
        document.querySelector("#task-description").value = "";
        setDepartmentMessage(
            "#department-manager-message",
            "Task assigned successfully.",
            "success"
        );
        showMessage("Task assigned successfully.", "success");
        await loadManagerDepartmentData();
        await loadWorkerTasks();
        await refreshOverviewAnalytics();
        await loadDepartmentReport();
        await loadWorkerSummary();
    } catch (error) {
        const message = error.status === 409
            ? "The worker and service request are in different departments."
            : error.message;
        setDepartmentMessage("#department-manager-message", message, "error");
        showMessage(message, "error");
    }
});

async function loadWorkerDepartmentWorkers() {
    const departmentId = document.querySelector("#worker-department").value;
    const workerSelect = document.querySelector("#worker-selection");
    workerSelect.replaceChildren(createSelectPlaceholder("Select a worker"));
    showDepartmentTableMessage(
        document.querySelector("#worker-tasks-table-body"),
        5,
        "Select a department and worker to view tasks."
    );

    if (!departmentId) {
        return;
    }

    try {
        const workers = await sendRequest(
            `/api/departments/${departmentId}/workers`,
            {method: "GET"}
        );
        populateWorkerSelect(workerSelect, workers);
    } catch (error) {
        setDepartmentMessage(
            "#worker-message",
            "Unable to load workers.",
            "error"
        );
        showMessage(error.message, "error");
    }
}

async function loadWorkerTasks() {
    const workerId = document.querySelector("#worker-selection").value;
    const tableBody = document.querySelector("#worker-tasks-table-body");

    if (!workerId) {
        showDepartmentTableMessage(
            tableBody,
            5,
            "Select a department and worker to view tasks."
        );
        return;
    }

    showDepartmentTableMessage(tableBody, 5, "Loading assigned tasks...");

    try {
        const tasks = await sendRequest(
            `/api/tasks?workerId=${workerId}`,
            {method: "GET"}
        );
        renderWorkerTasks(tableBody, tasks);
    } catch (error) {
        showDepartmentTableMessage(tableBody, 5, "Unable to load assigned tasks.");
        setDepartmentMessage("#worker-message", error.message, "error");
        showMessage(error.message, "error");
    }
}

function renderWorkerTasks(tableBody, tasks) {
    tableBody.replaceChildren();
    if (tasks.length === 0) {
        showDepartmentTableMessage(tableBody, 5, "No tasks are assigned to this worker.");
        return;
    }

    tasks.forEach((task) => {
        const row = document.createElement("tr");
        [
            task.taskId,
            task.requestId,
            task.description,
            task.status
        ].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = String(value);
            row.appendChild(cell);
        });

        const controlCell = document.createElement("td");
        const control = document.createElement("div");
        control.className = "task-status-control";
        const statusSelect = document.createElement("select");
        ["ASSIGNED", "IN_PROGRESS", "COMPLETED"].forEach((status) => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            statusSelect.appendChild(option);
        });
        statusSelect.value = task.status;

        const updateButton = document.createElement("button");
        updateButton.type = "button";
        updateButton.textContent = "Update";
        updateButton.addEventListener("click", async () => {
            await updateWorkerTaskStatus(task.taskId, statusSelect.value);
        });

        control.append(statusSelect, updateButton);
        controlCell.appendChild(control);
        row.appendChild(controlCell);
        tableBody.appendChild(row);
    });
}

async function updateWorkerTaskStatus(taskId, status) {
    try {
        await sendRequest(
            `/api/tasks/${taskId}/status?status=${encodeURIComponent(status)}`,
            {method: "PUT"}
        );
        setDepartmentMessage(
            "#worker-message",
            `Task ${taskId} updated to ${status}.`,
            "success"
        );
        showMessage(`Task ${taskId} updated to ${status}.`, "success");
        await loadWorkerTasks();
        await loadManagerDepartmentData();
        await refreshOverviewAnalytics();
        await loadDepartmentReport();
        await loadWorkerSummary();
    } catch (error) {
        const message = error.status === 400
            ? "The selected task status is invalid."
            : error.message;
        setDepartmentMessage("#worker-message", message, "error");
        showMessage(message, "error");
    }
}

document.querySelector("#worker-department").addEventListener("change", async () => {
    setDepartmentMessage("#worker-message", "", "");
    await loadWorkerDepartmentWorkers();
});

document.querySelector("#worker-selection").addEventListener("change", async () => {
    setDepartmentMessage("#worker-message", "", "");
    await loadWorkerTasks();
    await loadWorkerSummary();
});

loadDepartments();

function createStatCard(label, value) {
    const card = document.createElement("article");
    card.className = "stat-card";

    const valueElement = document.createElement("strong");
    valueElement.textContent = String(value);
    const labelElement = document.createElement("span");
    labelElement.textContent = label;
    card.append(valueElement, labelElement);
    return card;
}

async function refreshOverviewAnalytics() {
    const container = document.querySelector("#analytics-overview");
    container.replaceChildren();
    const loadingCard = createStatCard("Loading", "...");
    container.appendChild(loadingCard);

    try {
        const analytics = await sendRequest("/api/reports/overview", {method: "GET"});
        container.replaceChildren();

        [
            ["Total Events", analytics.totalEvents],
            ["Event Registrations", analytics.totalEventRegistrations],
            ["Total Service Requests", analytics.totalServiceRequests],
            ["Submitted Service Requests", analytics.submittedServiceRequests],
            ["Assigned Service Requests", analytics.assignedServiceRequests],
            ["In Progress Service Requests", analytics.inProgressServiceRequests],
            ["Completed Service Requests", analytics.completedServiceRequests],
            ["Total Departments", analytics.totalDepartments],
            ["Total Workers", analytics.totalWorkers],
            ["Total Tasks", analytics.totalTasks],
            ["Assigned Tasks", analytics.assignedTasks],
            ["In Progress Tasks", analytics.inProgressTasks],
            ["Completed Tasks", analytics.completedTasks],
            ["Free Events", analytics.freeEvents],
            ["Paid Events", analytics.paidEvents]
        ].forEach(([label, value]) => {
            container.appendChild(createStatCard(label, value));
        });
    } catch (error) {
        container.replaceChildren();
        const message = document.createElement("p");
        message.className = "stat-empty";
        message.textContent = "Unable to load overview analytics.";
        container.appendChild(message);
        showMessage(error.message, "error");
    }
}

async function loadEventEngagement() {
    const tableBody = document.querySelector("#event-engagement-table-body");
    const messageElement = document.querySelector("#event-engagement-message");
    messageElement.textContent = "Loading event engagement...";

    const loadingRow = document.createElement("tr");
    const loadingCell = document.createElement("td");
    loadingCell.colSpan = 4;
    loadingCell.textContent = "Loading...";
    loadingRow.appendChild(loadingCell);
    tableBody.replaceChildren(loadingRow);

    try {
        const events = await sendRequest("/api/reports/events", {method: "GET"});
        messageElement.textContent = "";
        tableBody.replaceChildren();

        if (events.length === 0) {
            messageElement.textContent = "No community events are available.";
            return;
        }

        events.forEach((event) => {
            const row = document.createElement("tr");
            [
                event.eventName,
                event.category,
                event.registrationCount,
                event.popularity
            ].forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = String(value);
                row.appendChild(cell);
            });
            tableBody.appendChild(row);
        });
    } catch (error) {
        tableBody.replaceChildren();
        messageElement.textContent = "Unable to load event engagement.";
        showMessage(error.message, "error");
    }
}

async function loadDepartmentReport() {
    const departmentId = document.querySelector("#manager-department").value;
    const container = document.querySelector("#department-report-content");
    container.replaceChildren();

    if (!departmentId) {
        const message = document.createElement("p");
        message.className = "stat-empty";
        message.textContent = "Select a department to view its report.";
        container.appendChild(message);
        return;
    }

    try {
        const report = await sendRequest(
            `/api/reports/departments/${departmentId}`,
            {method: "GET"}
        );
        container.replaceChildren();
        [
            ["Department", report.departmentName],
            ["Worker Count", report.workerCount],
            ["Assigned Service Requests", report.assignedServiceRequestCount],
            ["Total Tasks", report.totalTaskCount],
            ["Assigned Tasks", report.assignedTaskCount],
            ["In Progress Tasks", report.inProgressTaskCount],
            ["Completed Tasks", report.completedTaskCount]
        ].forEach(([label, value]) => {
            container.appendChild(createStatCard(label, value));
        });
    } catch (error) {
        container.replaceChildren();
        const message = document.createElement("p");
        message.className = "stat-empty";
        message.textContent = "Unable to load the department report.";
        container.appendChild(message);
        showMessage(error.message, "error");
    }
}

async function loadWorkerSummary() {
    const workerId = document.querySelector("#worker-selection").value;
    const container = document.querySelector("#worker-summary-content");
    container.replaceChildren();

    if (!workerId) {
        const message = document.createElement("p");
        message.className = "stat-empty";
        message.textContent = "Select a worker to view the summary.";
        container.appendChild(message);
        return;
    }

    try {
        const report = await sendRequest(
            `/api/reports/workers/${workerId}`,
            {method: "GET"}
        );
        container.replaceChildren();
        [
            ["Worker", report.workerName],
            ["Department ID", report.departmentId],
            ["Total Tasks", report.totalTaskCount],
            ["Assigned Tasks", report.assignedTaskCount],
            ["In Progress Tasks", report.inProgressTaskCount],
            ["Completed Tasks", report.completedTaskCount]
        ].forEach(([label, value]) => {
            container.appendChild(createStatCard(label, value));
        });
    } catch (error) {
        container.replaceChildren();
        const message = document.createElement("p");
        message.className = "stat-empty";
        message.textContent = "Unable to load the worker summary.";
        container.appendChild(message);
        showMessage(error.message, "error");
    }
}

document.querySelector("#refresh-analytics").addEventListener("click", async () => {
    await refreshOverviewAnalytics();
    await loadEventEngagement();
});

document.querySelector("#refresh-department-report").addEventListener("click", loadDepartmentReport);

refreshOverviewAnalytics();
loadEventEngagement();

let editingAnnouncementId = null;
let loadedAnnouncements = [];

function formatLocalDate(dateValue) {
    if (!dateValue) {
        return "Unavailable";
    }
    return String(dateValue);
}

async function loadAnnouncements() {
    const list = document.querySelector("#announcements-list");
    const message = document.querySelector("#announcements-message");
    list.replaceChildren();
    message.textContent = "Loading announcements...";

    try {
        const announcements = await sendRequest("/api/announcements", {method: "GET"});
        loadedAnnouncements = announcements;
        message.textContent = "";

        if (announcements.length === 0) {
            message.textContent = "No community announcements.";
            return;
        }

        announcements.forEach((announcement) => {
            list.appendChild(citizenAnnouncementCard(announcement));
        });
    } catch (error) {
        message.textContent = "Unable to load community announcements.";
        showMessage(error.message, "error");
    }
}

function citizenAnnouncementCard(announcement) {
    const card = document.createElement("article");
    card.className = "announcement-card";

    const title = document.createElement("h3");
    title.textContent = String(announcement.title);
    card.appendChild(title);

    const message = document.createElement("p");
    message.textContent = String(announcement.message);
    card.appendChild(message);

    const date = document.createElement("p");
    const dateLabel = document.createElement("strong");
    dateLabel.textContent = "Date Posted: ";
    date.append(dateLabel, document.createTextNode(formatLocalDate(announcement.datePosted)));
    card.appendChild(date);

    const citizenLabel = document.createElement("label");
    citizenLabel.textContent = "Citizen ID";
    const citizenInput = document.createElement("input");
    citizenInput.type = "text";
    citizenInput.placeholder = "Example: C001";

    const reasonLabel = document.createElement("label");
    reasonLabel.textContent = "Flag reason";
    const reasonInput = document.createElement("input");
    reasonInput.type = "text";
    reasonInput.placeholder = "Describe the issue";

    const flagButton = document.createElement("button");
    flagButton.type = "button";
    flagButton.className = "secondary-button";
    flagButton.textContent = "Flag Content";
    flagButton.addEventListener("click", async () => {
        await flagAnnouncementContent(
            announcement.announcementId,
            citizenInput.value,
            reasonInput.value
        );
    });

    card.append(citizenLabel, citizenInput, reasonLabel, reasonInput, flagButton);
    return card;
}

async function flagAnnouncementContent(announcementId, citizenId, reason) {
    const normalizedCitizenId = citizenId.trim();
    const normalizedReason = reason.trim();

    if (!normalizedCitizenId) {
        showMessage("Enter a Citizen ID before flagging an announcement.", "error");
        return;
    }
    if (!normalizedReason) {
        showMessage("Enter a reason before flagging the announcement.", "error");
        return;
    }

    try {
        await sendRequest("/api/content-flags", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                contentType: "ANNOUNCEMENT",
                contentId: announcementId,
                citizenId: normalizedCitizenId,
                reason: normalizedReason
            })
        });
        showMessage("Announcement has been flagged for review.", "success");
        await loadOpenFlags();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

function showAdminAnnouncementsMessage(message) {
    document.querySelector("#admin-announcements-message").textContent = message;
}

async function loadAdminAnnouncements() {
    const tableBody = document.querySelector("#admin-announcements-table-body");
    showAdminAnnouncementsTableMessage("Loading announcements...");

    try {
        const announcements = await sendRequest("/api/announcements", {method: "GET"});
        loadedAnnouncements = announcements;
        tableBody.replaceChildren();
        showAdminAnnouncementsMessage("");

        if (announcements.length === 0) {
            showAdminAnnouncementsTableMessage("No community announcements.");
            return;
        }

        announcements.forEach((announcement) => {
            tableBody.appendChild(adminAnnouncementRow(announcement));
        });
    } catch (error) {
        showAdminAnnouncementsTableMessage("Unable to load announcements.");
        showAdminAnnouncementsMessage(error.message);
        showMessage(error.message, "error");
    }
}

function showAdminAnnouncementsTableMessage(message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = message;
    row.appendChild(cell);
    document.querySelector("#admin-announcements-table-body").replaceChildren(row);
}

function adminAnnouncementRow(announcement) {
    const row = document.createElement("tr");
    [
        announcement.announcementId,
        announcement.title,
        announcement.message,
        formatLocalDate(announcement.datePosted)
    ].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.appendChild(cell);
    });

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "admin-announcement-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => beginEditAnnouncement(announcement));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteAnnouncement(announcement.announcementId));

    actions.append(editButton, deleteButton);
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
    return row;
}

function resetAnnouncementForm() {
    document.querySelector("#admin-announcement-form").reset();
    document.querySelector("#announcement-form-heading").textContent = "Create Announcement";
    document.querySelector("#save-announcement").textContent = "Create Announcement";
    document.querySelector("#cancel-announcement-edit").hidden = true;
    editingAnnouncementId = null;
}

function beginEditAnnouncement(announcement) {
    const form = document.querySelector("#admin-announcement-form");
    form.elements.title.value = announcement.title;
    form.elements.message.value = announcement.message;
    document.querySelector("#announcement-form-heading").textContent = "Edit Announcement";
    document.querySelector("#save-announcement").textContent = "Save Changes";
    document.querySelector("#cancel-announcement-edit").hidden = false;
    editingAnnouncementId = announcement.announcementId;
    form.scrollIntoView({behavior: "smooth", block: "start"});
}

async function saveAnnouncement(event) {
    event.preventDefault();
    const form = event.target;
    const title = form.elements.title.value.trim();
    const message = form.elements.message.value.trim();

    if (!title || !message) {
        showAdminAnnouncementsMessage("Enter both a title and message.");
        showMessage("Enter both a title and message.", "error");
        return;
    }

    const url = editingAnnouncementId === null
        ? "/api/announcements"
        : `/api/announcements/${editingAnnouncementId}`;
    const method = editingAnnouncementId === null ? "POST" : "PUT";

    try {
        await sendRequest(url, {
            method,
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({title, message})
        });
        showMessage(
            editingAnnouncementId === null
                ? "Announcement created."
                : "Announcement updated.",
            "success"
        );
        resetAnnouncementForm();
        await loadAdminAnnouncements();
        await loadAnnouncements();
    } catch (error) {
        showAdminAnnouncementsMessage(error.message);
        showMessage(error.message, "error");
    }
}

async function deleteAnnouncement(announcementId) {
    if (!window.confirm("Are you sure you want to delete this announcement?")) {
        return;
    }

    try {
        await sendRequest(`/api/announcements/${announcementId}`, {method: "DELETE"});
        showMessage("Announcement deleted.", "success");
        if (editingAnnouncementId === announcementId) {
            resetAnnouncementForm();
        }
        await loadAdminAnnouncements();
        await loadAnnouncements();
        await loadOpenFlags();
    } catch (error) {
        showAdminAnnouncementsMessage(error.message);
        showMessage(error.message, "error");
    }
}

async function loadOpenFlags() {
    const tableBody = document.querySelector("#open-flags-table-body");
    const message = document.querySelector("#open-flags-message");
    message.textContent = "Loading open content flags...";
    showOpenFlagsTableMessage("Loading...");

    try {
        const flags = await sendRequest(
            "/api/content-flags?status=OPEN",
            {method: "GET"}
        );
        tableBody.replaceChildren();
        message.textContent = "";

        if (flags.length === 0) {
            message.textContent = "No open content flags.";
            return;
        }

        for (const flag of flags) {
            tableBody.appendChild(await openFlagRow(flag));
        }
    } catch (error) {
        showOpenFlagsTableMessage("Unable to load open content flags.");
        message.textContent = error.message;
        showMessage(error.message, "error");
    }
}

function showOpenFlagsTableMessage(value) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.textContent = value;
    row.appendChild(cell);
    document.querySelector("#open-flags-table-body").replaceChildren(row);
}

async function openFlagRow(flag) {
    const row = document.createElement("tr");
    let contentLabel = `${flag.contentType} (ID ${flag.contentId})`;

    if (flag.contentType === "ANNOUNCEMENT") {
        const announcement = loadedAnnouncements.find(
            (item) => item.announcementId === flag.contentId
        );
        if (announcement) {
            contentLabel = `Announcement: ${announcement.title}`;
        }
    } else if (flag.contentType === "EVENT") {
        try {
            const event = await sendRequest(`/api/events/${flag.contentId}`, {method: "GET"});
            contentLabel = `Event: ${event.eventName}`;
        } catch (error) {
            contentLabel = "Event: unavailable";
        }
    }

    [
        flag.flagId,
        contentLabel,
        flag.contentId,
        flag.citizenId,
        flag.reason,
        formatLocalDate(flag.dateFlagged),
        flag.status
    ].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.appendChild(cell);
    });

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "flag-actions";

    const resolveButton = document.createElement("button");
    resolveButton.type = "button";
    resolveButton.textContent = "Resolve";
    resolveButton.addEventListener("click", async () => {
        await updateFlagStatus(flag.flagId, "RESOLVED");
    });

    const dismissButton = document.createElement("button");
    dismissButton.type = "button";
    dismissButton.className = "secondary-button";
    dismissButton.textContent = "Dismiss";
    dismissButton.addEventListener("click", async () => {
        await updateFlagStatus(flag.flagId, "DISMISSED");
    });

    actions.append(resolveButton, dismissButton);
    actionsCell.appendChild(actions);
    row.appendChild(actionsCell);
    return row;
}

async function updateFlagStatus(flagId, status) {
    const confirmationMessage = status === "RESOLVED"
        ? "Mark this flag as resolved? Use this after the reported content has been addressed."
        : "Dismiss this flag? Use this when no action on the reported content is necessary.";

    if (!window.confirm(confirmationMessage)) {
        return;
    }

    try {
        await sendRequest(
            `/api/content-flags/${flagId}/status?status=${encodeURIComponent(status)}`,
            {method: "PUT"}
        );
        const action = status === "RESOLVED" ? "resolved" : "dismissed";
        showMessage(`Flag ${flagId} ${action}.`, "success");
        await loadOpenFlags();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

document.querySelector("#refresh-announcements").addEventListener("click", loadAnnouncements);
document.querySelector("#refresh-admin-announcements").addEventListener("click", loadAdminAnnouncements);
document.querySelector("#refresh-open-flags").addEventListener("click", loadOpenFlags);
document.querySelector("#admin-announcement-form").addEventListener("submit", saveAnnouncement);
document.querySelector("#cancel-announcement-edit").addEventListener("click", resetAnnouncementForm);

loadAnnouncements();
loadAdminAnnouncements();
loadOpenFlags();
