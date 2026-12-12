package com.example.adoptionservice;

import com.example.adoptionservice.messaging.AdoptionEventPublisher;
import feign.FeignException;
import feign.RetryableException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class AdoptionController {
    private final AdopterRepository adopters;
    private final AdoptionRequestRepository requests;
    private final AdoptionReviewRepository reviews;
    private final AdoptionAgreementRepository agreements;
    private final HandoverRepository handovers;
    private final PetClient petClient;
    private final AdoptionEventPublisher eventPublisher;

    public AdoptionController(AdopterRepository adopters, AdoptionRequestRepository requests,
                              AdoptionReviewRepository reviews, AdoptionAgreementRepository agreements,
                              HandoverRepository handovers, PetClient petClient,
                              AdoptionEventPublisher eventPublisher) {
        this.adopters = adopters;
        this.requests = requests;
        this.reviews = reviews;
        this.agreements = agreements;
        this.handovers = handovers;
        this.petClient = petClient;
        this.eventPublisher = eventPublisher;
    }

    @GetMapping("/adoption-requests/pet-instance")
    public Map<String, String> petInstance() {
        try {
            return petClient.getPetInstanceInfo();
        } catch (RetryableException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
        } catch (FeignException exception) {
            if (exception.status() == 503 || exception.status() <= 0) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Pet Service returned an error", exception);
        }
    }

    @PostMapping("/adopters")
    @ResponseStatus(HttpStatus.CREATED)
    public Adopter createAdopter(@Valid @RequestBody AdopterInput input) {
        return adopters.findByEmail(input.email())
                .orElseGet(() -> adopters.save(new Adopter(input.fullName(), input.email(), input.phone(), input.address())));
    }

    @GetMapping("/adopters")
    public List<Adopter> allAdopters() { return adopters.findAll(); }

    @PutMapping("/adopters/{id}")
    public Adopter updateAdopter(@PathVariable Long id, @Valid @RequestBody AdopterInput input) {
        Adopter existing = adopters.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Adopter not found"));
        adopters.findByEmail(input.email().trim())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already used by another adopter");
                });
        existing.setFullName(input.fullName().trim());
        existing.setEmail(input.email().trim());
        existing.setPhone(input.phone().trim());
        existing.setAddress(input.address() == null ? null : input.address().trim());
        return adopters.save(existing);
    }

    @DeleteMapping("/adopters/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAdopter(@PathVariable Long id) {
        if (!adopters.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Adopter not found");
        adopters.deleteById(id);
    }

    @GetMapping("/handovers")
    public List<Handover> allHandovers() { return handovers.findAll(); }

    @PostMapping("/adoption-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public AdoptionRequest apply(@Valid @RequestBody RequestInput input) {
        if (!adopters.existsById(input.adopterId()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Adopter not found");
        PetClient.PetView pet = pet(input.petId());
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

    private PetClient.PetView pet(Long id) {
        try {
            return petClient.getPet(id);
        } catch (RetryableException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
        } catch (FeignException exception) {
            if (exception.status() == 404)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found", exception);
            if (exception.status() == 503 || exception.status() <= 0)
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Pet Service returned an error", exception);
        }
    }

    private void updatePetStatus(Long petId, String status) {
        try {
            petClient.updatePetStatus(petId, Map.of("status", status));
        } catch (RetryableException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
        } catch (FeignException exception) {
            if (exception.status() == 404)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found", exception);
            if (exception.status() == 409)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Pet status changed; adoption operation rejected", exception);
            if (exception.status() == 503 || exception.status() <= 0)
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Pet Service returned an error", exception);
        }
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return Map.of("message", msg.isBlank() ? "Validation failed" : msg);
    }

    public record AdopterInput(
            @NotBlank(message = "Full name is required") @Size(min = 2, max = 100) String fullName,
            @Email(message = "Invalid email format") @NotBlank(message = "Email is required") String email,
            @NotBlank(message = "Phone is required") @Pattern(regexp = "^[0-9+\\-\\s()]{9,20}$", message = "Phone must be 9-20 digits") String phone,
            @Size(max = 250) String address) {}
    public record RequestInput(@NotNull Long petId, @NotNull Long adopterId) {}
    public record ReviewInput(@NotBlank String decision, String comment) {}
    public record HandoverInput(@NotNull LocalDateTime scheduledAt) {}
}
