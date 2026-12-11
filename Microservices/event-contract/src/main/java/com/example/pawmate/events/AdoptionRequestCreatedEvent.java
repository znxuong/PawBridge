
package com.example.pawmate.events;

import java.time.Instant;

public record AdoptionRequestCreatedEvent(
        String eventId,
        String eventType,
        Instant occurredAt,
        Long adoptionRequestId,
        Long adopterId,
        Long petId
) {}
