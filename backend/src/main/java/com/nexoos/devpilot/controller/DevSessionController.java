package com.nexoos.devpilot.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.devpilot.dto.DevSessionRequest;
import com.nexoos.devpilot.dto.DevSessionResponse;
import com.nexoos.devpilot.service.DevSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dev/sessions")
@Tag(name = "DevPilot - Diário de Bordo", description = "Registro e histórico de sessões de codificação e diário dev.")
public class DevSessionController {

    private final DevSessionService devSessionService;

    public DevSessionController(DevSessionService devSessionService) {
        this.devSessionService = devSessionService;
    }

    @GetMapping
    @Operation(summary = "Listar sessões de desenvolvimento com filtros por projeto e busca")
    public ResponseEntity<ApiResponse<List<DevSessionResponse>>> list(
            @RequestParam(required = false) Long devProjectId,
            @RequestParam(required = false) String query) {
        List<DevSessionResponse> sessions = devSessionService.list(devProjectId, query);
        return ResponseEntity.ok(ApiResponse.ok(sessions));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter sessão de desenvolvimento por ID")
    public ResponseEntity<ApiResponse<DevSessionResponse>> getById(@PathVariable Long id) {
        DevSessionResponse session = devSessionService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(session));
    }

    @PostMapping
    @Operation(summary = "Registrar nova sessão no diário de bordo")
    public ResponseEntity<ApiResponse<DevSessionResponse>> create(@Valid @RequestBody DevSessionRequest request) {
        DevSessionResponse created = devSessionService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Sessão registrada com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar sessão existente")
    public ResponseEntity<ApiResponse<DevSessionResponse>> update(@PathVariable Long id, @Valid @RequestBody DevSessionRequest request) {
        DevSessionResponse updated = devSessionService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Sessão atualizada com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir sessão do diário")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        devSessionService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Sessão excluída com sucesso.", null));
    }
}

