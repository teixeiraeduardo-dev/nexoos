package com.nexoos.devpilot.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.devpilot.dto.DevProjectRequest;
import com.nexoos.devpilot.dto.DevProjectResponse;
import com.nexoos.devpilot.model.DevProjectStatus;
import com.nexoos.devpilot.service.DevProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dev/projects")
@Tag(name = "DevPilot - Projetos", description = "Gerenciamento de projetos de desenvolvimento de software e repositórios.")
public class DevProjectController {

    private final DevProjectService devProjectService;

    public DevProjectController(DevProjectService devProjectService) {
        this.devProjectService = devProjectService;
    }

    @GetMapping
    @Operation(summary = "Listar projetos de desenvolvimento com filtros de status e busca")
    public ResponseEntity<ApiResponse<List<DevProjectResponse>>> list(
            @RequestParam(required = false) DevProjectStatus status,
            @RequestParam(required = false) String query) {
        List<DevProjectResponse> projects = devProjectService.list(status, query);
        return ResponseEntity.ok(ApiResponse.ok(projects));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter projeto de desenvolvimento por ID")
    public ResponseEntity<ApiResponse<DevProjectResponse>> getById(@PathVariable Long id) {
        DevProjectResponse project = devProjectService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(project));
    }

    @PostMapping
    @Operation(summary = "Criar novo projeto de desenvolvimento")
    public ResponseEntity<ApiResponse<DevProjectResponse>> create(@Valid @RequestBody DevProjectRequest request) {
        DevProjectResponse created = devProjectService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Projeto de desenvolvimento criado com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar projeto de desenvolvimento existente")
    public ResponseEntity<ApiResponse<DevProjectResponse>> update(@PathVariable Long id, @Valid @RequestBody DevProjectRequest request) {
        DevProjectResponse updated = devProjectService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Projeto de desenvolvimento atualizado com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir projeto de desenvolvimento")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        devProjectService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Projeto de desenvolvimento excluído com sucesso.", null));
    }
}

