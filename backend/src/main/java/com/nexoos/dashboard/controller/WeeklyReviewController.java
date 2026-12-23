package com.nexoos.dashboard.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.dashboard.dto.WeeklyReviewRequest;
import com.nexoos.dashboard.dto.WeeklyReviewResponse;
import com.nexoos.dashboard.service.WeeklyReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/weekly-reviews")
@Tag(name = "Revisão Semanal", description = "CRUD de revisões semanais para reflexão e planejamento.")
public class WeeklyReviewController {

    private final WeeklyReviewService weeklyReviewService;

    public WeeklyReviewController(WeeklyReviewService weeklyReviewService) {
        this.weeklyReviewService = weeklyReviewService;
    }

    @GetMapping
    @Operation(summary = "Listar todas as revisões semanais")
    public ResponseEntity<ApiResponse<List<WeeklyReviewResponse>>> listAll() {
        List<WeeklyReviewResponse> reviews = weeklyReviewService.listAll();
        return ResponseEntity.ok(ApiResponse.ok(reviews));
    }

    @GetMapping("/current")
    @Operation(summary = "Obter revisão semanal da semana corrente")
    public ResponseEntity<ApiResponse<WeeklyReviewResponse>> getCurrentWeek() {
        WeeklyReviewResponse review = weeklyReviewService.getCurrentWeek();
        return ResponseEntity.ok(ApiResponse.ok(review));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter revisão semanal por ID")
    public ResponseEntity<ApiResponse<WeeklyReviewResponse>> getById(@PathVariable Long id) {
        WeeklyReviewResponse review = weeklyReviewService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(review));
    }

    @PostMapping
    @Operation(summary = "Criar nova revisão semanal")
    public ResponseEntity<ApiResponse<WeeklyReviewResponse>> create(@Valid @RequestBody WeeklyReviewRequest request) {
        WeeklyReviewResponse created = weeklyReviewService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Revisão semanal criada com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar revisão semanal")
    public ResponseEntity<ApiResponse<WeeklyReviewResponse>> update(@PathVariable Long id, @Valid @RequestBody WeeklyReviewRequest request) {
        WeeklyReviewResponse updated = weeklyReviewService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Revisão semanal atualizada com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir revisão semanal")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        weeklyReviewService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Revisão semanal excluída com sucesso.", null));
    }
}
