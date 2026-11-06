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

    return card;
}

function citizenIdValue() {
    return document.querySelector("#event-citizen-id").value.trim();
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
