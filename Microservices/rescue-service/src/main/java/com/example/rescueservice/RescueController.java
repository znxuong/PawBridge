package com.example.rescueservice;

import feign.FeignException;
import feign.RetryableException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api")
public class RescueController {
    private final RescueReportRepository reports;
    private final RescueCaseRepository cases;
    private final TreatmentRecordRepository treatments;
    private final RescueTeamRepository teams;
    private final PetClient petClient;

    public RescueController(RescueReportRepository reports, RescueCaseRepository cases,
                            TreatmentRecordRepository treatments, RescueTeamRepository teams,
                            PetClient petClient) {
        this.reports = reports;
        this.cases = cases;
        this.treatments = treatments;
        this.teams = teams;
        this.petClient = petClient;
    }

    @PostMapping("/rescue-teams")
    @ResponseStatus(HttpStatus.CREATED)
    public RescueTeam createTeam(@Valid @RequestBody TeamInput input) {
        return teams.save(new RescueTeam(input.name(), input.contact()));
    }

    @GetMapping("/rescue-teams")
    public List<RescueTeam> allTeams() { return teams.findAll(); }

    @PostMapping("/rescue-reports")
    @ResponseStatus(HttpStatus.CREATED)
    public RescueReport report(@Valid @RequestBody ReportInput input) {
        return reports.save(new RescueReport(input.description(), input.location(), input.initialCondition()));
    }

    @GetMapping("/rescue-reports")
    public List<RescueReport> reports() { return reports.findAll(); }

    @GetMapping("/rescue-cases")
    public List<RescueCase> allCases() { return cases.findAll(); }

    @GetMapping("/rescue-cases/{id}/treatments")
    public List<TreatmentRecord> caseTreatments(@PathVariable Long id) {
        return treatments.findByCaseId(id);
    }

    @PostMapping("/rescue-cases")
    @ResponseStatus(HttpStatus.CREATED)
    public RescueCase createCase(@Valid @RequestBody CaseInput input) {
        RescueReport report = reports.findById(input.reportId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rescue report not found"));
        if (!teams.existsById(input.teamId()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rescue team not found");
        if (cases.findByReportId(report.getId()).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Report already has a rescue case");
        return cases.save(new RescueCase(report.getId(), input.teamId()));
    }

    @PostMapping("/rescue-cases/{id}/treatments")
    @ResponseStatus(HttpStatus.CREATED)
    public TreatmentRecord addTreatment(@PathVariable Long id, @Valid @RequestBody TreatmentInput input) {
        if (!cases.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rescue case not found");
        return treatments.save(new TreatmentRecord(id, input.details()));
    }

    @PostMapping("/rescue-cases/{id}/complete")
    public RescueCase complete(@PathVariable Long id, @Valid @RequestBody PetInput pet) {
        RescueCase rescueCase = cases.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rescue case not found"));
        RescueReport report = reports.findById(rescueCase.getReportId()).orElseThrow();
        try {
            petClient.createRescuedPet(new PetClient.PetIntake(
                    pet.name(), pet.speciesId(), pet.breedId(),
                    report.getDescription(), report.getId()));
        } catch (RetryableException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
        } catch (FeignException exception) {
            if (exception.status() == 503 || exception.status() <= 0) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Pet Service is unavailable", exception);
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Pet Service rejected rescued pet (HTTP " + exception.status() + ")", exception);
        }
        rescueCase.setStatus("COMPLETED");
        report.setStatus("RESCUED");
        reports.save(report);
        return cases.save(rescueCase);
    }

    public record ReportInput(@NotBlank String description, @NotBlank String location, String initialCondition) {}
    public record TeamInput(@NotBlank String name, String contact) {}
    public record CaseInput(@NotNull Long reportId, @NotNull Long teamId) {}
    public record TreatmentInput(@NotBlank String details) {}
    public record PetInput(@NotBlank String name, Long speciesId, Long breedId) {}
}
