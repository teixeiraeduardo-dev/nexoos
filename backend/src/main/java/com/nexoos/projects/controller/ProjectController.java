package com.nexoos.projects.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.common.model.Priority;
import com.nexoos.common.model.ProjectStatus;
import com.nexoos.projects.dto.MilestoneRequest;
import com.nexoos.projects.dto.MilestoneResponse;
import com.nexoos.projects.dto.ProjectRequest;
import com.nexoos.projects.dto.ProjectResponse;
import com.nexoos.projects.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@Tag(name = "Projetos", description = "CRUD completo de projetos com marcos (milestones) e cálculo de progresso.")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    @Operation(summary = "Listar projetos com filtros")
    public ResponseEntity<ApiResponse<List<ProjectResponse>>> list(
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) String query) {
        List<ProjectResponse> projects = projectService.list(status, priority, query);
        return ResponseEntity.ok(ApiResponse.ok(projects));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter projeto por ID com marcos e progresso")
    public ResponseEntity<ApiResponse<ProjectResponse>> getById(@PathVariable Long id) {
        ProjectResponse project = projectService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(project));
    }

    @PostMapping
    @Operation(summary = "Criar novo projeto")
    public ResponseEntity<ApiResponse<ProjectResponse>> create(@Valid @RequestBody ProjectRequest request) {
        ProjectResponse created = projectService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Projeto criado com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar projeto existente")
    public ResponseEntity<ApiResponse<ProjectResponse>> update(@PathVariable Long id, @Valid @RequestBody ProjectRequest request) {
        ProjectResponse updated = projectService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Projeto atualizado com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir projeto")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        projectService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Projeto excluído com sucesso.", null));
    }

    // --- Milestone Sub-Resource ---

    @PostMapping("/{projectId}/milestones")
    @Operation(summary = "Adicionar marco ao projeto")
    public ResponseEntity<ApiResponse<MilestoneResponse>> addMilestone(
            @PathVariable Long projectId, @Valid @RequestBody MilestoneRequest request) {
        MilestoneResponse milestone = projectService.addMilestone(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Marco adicionado.", milestone));
    }

    @PatchMapping("/{projectId}/milestones/{milestoneId}/toggle")
    @Operation(summary = "Alternar conclusão de marco")
    public ResponseEntity<ApiResponse<MilestoneResponse>> toggleMilestone(
            @PathVariable Long projectId, @PathVariable Long milestoneId) {
        MilestoneResponse toggled = projectService.toggleMilestone(projectId, milestoneId);
        return ResponseEntity.ok(ApiResponse.ok("Marco atualizado.", toggled));
    }

    @DeleteMapping("/{projectId}/milestones/{milestoneId}")
    @Operation(summary = "Excluir marco do projeto")
    public ResponseEntity<ApiResponse<Void>> deleteMilestone(
            @PathVariable Long projectId, @PathVariable Long milestoneId) {
        projectService.deleteMilestone(projectId, milestoneId);
        return ResponseEntity.ok(ApiResponse.ok("Marco excluído.", null));
    }
}
