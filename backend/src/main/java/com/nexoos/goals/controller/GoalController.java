package com.nexoos.goals.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.common.model.GoalHorizon;
import com.nexoos.common.model.GoalStatus;
import com.nexoos.goals.dto.*;
import com.nexoos.goals.service.GoalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/goals")
@Tag(name = "Objetivos", description = "CRUD completo de objetivos com marcos e progresso.")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    @Operation(summary = "Listar objetivos com filtros por horizonte e status")
    public ResponseEntity<ApiResponse<List<GoalResponse>>> list(
            @RequestParam(required = false) GoalHorizon horizon,
            @RequestParam(required = false) GoalStatus status) {
        List<GoalResponse> goals = goalService.list(horizon, status);
        return ResponseEntity.ok(ApiResponse.ok(goals));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter objetivo por ID com marcos e progresso")
    public ResponseEntity<ApiResponse<GoalResponse>> getById(@PathVariable Long id) {
        GoalResponse goal = goalService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(goal));
    }

    @PostMapping
    @Operation(summary = "Criar novo objetivo")
    public ResponseEntity<ApiResponse<GoalResponse>> create(@Valid @RequestBody GoalRequest request) {
        GoalResponse created = goalService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Objetivo criado com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar objetivo existente")
    public ResponseEntity<ApiResponse<GoalResponse>> update(@PathVariable Long id, @Valid @RequestBody GoalRequest request) {
        GoalResponse updated = goalService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Objetivo atualizado com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir objetivo")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        goalService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Objetivo excluído com sucesso.", null));
    }

    // --- Milestone Sub-Resource ---

    @PostMapping("/{goalId}/milestones")
    @Operation(summary = "Adicionar marco ao objetivo")
    public ResponseEntity<ApiResponse<GoalMilestoneResponse>> addMilestone(
            @PathVariable Long goalId, @Valid @RequestBody GoalMilestoneRequest request) {
        GoalMilestoneResponse milestone = goalService.addMilestone(goalId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Marco adicionado.", milestone));
    }

    @PatchMapping("/{goalId}/milestones/{milestoneId}/toggle")
    @Operation(summary = "Alternar conclusão de marco do objetivo")
    public ResponseEntity<ApiResponse<GoalMilestoneResponse>> toggleMilestone(
            @PathVariable Long goalId, @PathVariable Long milestoneId) {
        GoalMilestoneResponse toggled = goalService.toggleMilestone(goalId, milestoneId);
        return ResponseEntity.ok(ApiResponse.ok("Marco atualizado.", toggled));
    }

    @DeleteMapping("/{goalId}/milestones/{milestoneId}")
    @Operation(summary = "Excluir marco do objetivo")
    public ResponseEntity<ApiResponse<Void>> deleteMilestone(
            @PathVariable Long goalId, @PathVariable Long milestoneId) {
        goalService.deleteMilestone(goalId, milestoneId);
        return ResponseEntity.ok(ApiResponse.ok("Marco excluído.", null));
    }
}
