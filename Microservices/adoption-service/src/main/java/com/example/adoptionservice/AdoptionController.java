package com.example.adoptionservice;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import com.example.adoptionservice.messaging.AdoptionEventPublisher;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AdoptionController {
    private final AdopterRepository adopters;
    private final AdoptionRequestRepository requests;
    private final AdoptionReviewRepository reviews;
    private final AdoptionAgreementRepository agreements;
    private final HandoverRepository handovers;
    private final RestClient petClient;
    private final AdoptionEventPublisher eventPublisher;

    public AdoptionController(AdopterRepository adopters, AdoptionRequestRepository requests,
                              AdoptionReviewRepository reviews, AdoptionAgreementRepository agreements,
                              HandoverRepository handovers, RestClient.Builder builder,
                              AdoptionEventPublisher eventPublisher,
                              @Value("${clients.pet-service.url}") String petServiceUrl) {
        this.adopters = adopters; this.requests = requests; this.reviews = reviews;
        this.agreements = agreements; this.handovers = handovers;
        this.eventPublisher = eventPublisher;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(2000);
        requestFactory.setReadTimeout(3000);
        this.petClient = builder.requestFactory(requestFactory).baseUrl(petServiceUrl).build();
    }

    @PostMapping("/adopters")
    @ResponseStatus(HttpStatus.CREATED)
    public Adopter createAdopter(@Valid @RequestBody AdopterInput input) {
        // The public form may be submitted more than once with the same email.
        // Reuse the existing adopter so a unique-email constraint does not turn into a 500.
        return adopters.findByEmail(input.email())
                .orElseGet(() -> adopters.save(new Adopter(input.fullName(), input.email(), input.phone(), input.address())));
    }

    @PostMapping("/adoption-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public AdoptionRequest apply(@Valid @RequestBody RequestInput input) {
        if (!adopters.existsById(input.adopterId()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Adopter not found");
        PetView pet = pet(input.petId());
        if (!"AVAILABLE".equals(pet.status()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pet is not available for adoption");
        AdoptionRequest saved = requests.save(new AdoptionRequest(input.petId(), input.adopterId()));
        eventPublisher.publishRequestCreated(saved.getId(), saved.getAdopterId(), saved.getPetId());
        return saved;
    }

    @GetMapping("/adoption-requests")
    public List<AdoptionRequest> allRequests() { return requests.findAll(); }

    @PostMapping("/adoption-requests/{id}/review")
    public AdoptionReview review(@PathVariable Long id, @Valid @RequestBody ReviewInput input) {
        AdoptionRequest request = request(id);
        if (!"PENDING".equals(request.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can be reviewed");
        String decision = input.decision().toUpperCase();
        if (!decision.equals("APPROVED") && !decision.equals("REJECTED"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Decision must be APPROVED or REJECTED");
        if (decision.equals("APPROVED")) {
            updatePetStatus(request.getPetId(), "RESERVED");
            request.setStatus("APPROVED");
            agreements.save(new AdoptionAgreement(request.getId(), input.comment() == null ? "Responsible care" : input.comment()));
        } else request.setStatus("REJECTED");
        requests.save(request);
        return reviews.save(new AdoptionReview(id, decision, input.comment()));
    }

    @PostMapping("/adoption-requests/{id}/handover")
    @ResponseStatus(HttpStatus.CREATED)
    public Handover schedule(@PathVariable Long id, @Valid @RequestBody HandoverInput input) {
        AdoptionRequest request = request(id);
        if (!"APPROVED".equals(request.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Request must be approved before handover");
        AdoptionAgreement agreement = agreements.findByRequestId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Adoption agreement is missing"));
        agreement.sign();
        agreements.save(agreement);
        return handovers.save(new Handover(id, input.scheduledAt()));
    }

    @PostMapping("/handovers/{id}/complete")
    public Handover completeHandover(@PathVariable Long id) {
        Handover handover = handovers.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Handover not found"));
        AdoptionRequest request = request(handover.getRequestId());
        if (!"APPROVED".equals(request.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Request is not approved");
        updatePetStatus(request.getPetId(), "ADOPTED");
        handover.complete();
        request.setStatus("COMPLETED");
        requests.save(request);
        return handovers.save(handover);
    }

    @PostMapping("/adoption-requests/{id}/cancel")
    public AdoptionRequest cancel(@PathVariable Long id) {
        AdoptionRequest request = request(id);
        if (!"PENDING".equals(request.getStatus()) && !"APPROVED".equals(request.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Request cannot be cancelled");
        if ("APPROVED".equals(request.getStatus())) updatePetStatus(request.getPetId(), "AVAILABLE");
        request.setStatus("CANCELLED");
        return requests.save(request);
    }

    private AdoptionRequest request(Long id) {
        return requests.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Adoption request not found"));
    }

    private PetView pet(Long id) {
        try {
            return petClient.get().uri("/api/pets/{id}", id).retrieve().body(PetView.class);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 404)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found", exception);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Pet Service returned an error", exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not read pet from Pet Service: " + exception.getMessage(), exception);
        }
    }

    private void updatePetStatus(Long petId, String status) {
        try {
            petClient.put().uri("/api/pets/{id}/status", petId)
                    .body(Map.of("status", status)).retrieve().toBodilessEntity();
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 404)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found", exception);
            if (exception.getStatusCode().value() == 409)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Pet status changed; adoption operation rejected", exception);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Pet Service returned an error", exception);
        } catch (ResourceAccessException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not update pet in Pet Service: " + exception.getMessage(), exception);
        }
    }

    private record PetView(Long id, String status) {}
    public record AdopterInput(@NotBlank String fullName, @Email @NotBlank String email,
                               @NotBlank String phone, String address) {}
    public record RequestInput(@NotNull Long petId, @NotNull Long adopterId) {}
    public record ReviewInput(@NotBlank String decision, String comment) {}
    public record HandoverInput(@NotNull LocalDateTime scheduledAt) {}
}
