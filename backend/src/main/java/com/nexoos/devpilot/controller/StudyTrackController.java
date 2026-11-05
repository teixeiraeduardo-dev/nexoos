package com.nexoos.devpilot.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.devpilot.dto.StudyTrackRequest;
import com.nexoos.devpilot.dto.StudyTrackResponse;
import com.nexoos.devpilot.dto.StudyTrackStepRequest;
import com.nexoos.devpilot.model.StudyTrackStatus;
import com.nexoos.devpilot.service.StudyTrackService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dev/study-tracks")
@Tag(name = "DevPilot - Trilhas de Estudo", description = "Trilhas de aprendizado e desenvolvimento de habilidades técnicas.")
public class StudyTrackController {

    private final StudyTrackService studyTrackService;

    public StudyTrackController(StudyTrackService studyTrackService) {
        this.studyTrackService = studyTrackService;
    }

    @GetMapping
    @Operation(summary = "Listar trilhas de estudo com filtros e busca")
    public ResponseEntity<ApiResponse<List<StudyTrackResponse>>> list(
            @RequestParam(required = false) StudyTrackStatus status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String query) {
        List<StudyTrackResponse> tracks = studyTrackService.list(status, category, query);
        return ResponseEntity.ok(ApiResponse.ok(tracks));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter trilha de estudo por ID com seus passos")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> getById(@PathVariable Long id) {
        StudyTrackResponse track = studyTrackService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(track));
    }

    @PostMapping
    @Operation(summary = "Criar nova trilha de estudo")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> create(@Valid @RequestBody StudyTrackRequest request) {
        StudyTrackResponse created = studyTrackService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Trilha de estudo criada com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar trilha de estudo existente")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> update(@PathVariable Long id, @Valid @RequestBody StudyTrackRequest request) {
        StudyTrackResponse updated = studyTrackService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Trilha atualizada com sucesso.", updated));
    }

    @PostMapping("/{id}/steps")
    @Operation(summary = "Adicionar etapa na trilha de estudo")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> addStep(@PathVariable Long id, @Valid @RequestBody StudyTrackStepRequest request) {
        StudyTrackResponse updated = studyTrackService.addStep(id, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Etapa adicionada com sucesso.", updated));
    }

    @PutMapping("/{id}/steps/{stepId}")
    @Operation(summary = "Atualizar etapa da trilha de estudo")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> updateStep(
            @PathVariable Long id,
            @PathVariable Long stepId,
            @Valid @RequestBody StudyTrackStepRequest request) {
        StudyTrackResponse updated = studyTrackService.updateStep(id, stepId, request);
        return ResponseEntity.ok(ApiResponse.ok("Etapa atualizada com sucesso.", updated));
    }

    @PatchMapping("/{id}/steps/{stepId}/toggle")
    @Operation(summary = "Alternar status de conclusão da etapa")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> toggleStep(@PathVariable Long id, @PathVariable Long stepId) {
        StudyTrackResponse updated = studyTrackService.toggleStep(id, stepId);
        return ResponseEntity.ok(ApiResponse.ok("Status da etapa alterado.", updated));
    }

    @DeleteMapping("/{id}/steps/{stepId}")
    @Operation(summary = "Remover etapa da trilha de estudo")
    public ResponseEntity<ApiResponse<StudyTrackResponse>> deleteStep(@PathVariable Long id, @PathVariable Long stepId) {
        StudyTrackResponse updated = studyTrackService.deleteStep(id, stepId);
        return ResponseEntity.ok(ApiResponse.ok("Etapa removida com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir trilha de estudo")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        studyTrackService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Trilha de estudo excluída com sucesso.", null));
    }
}

