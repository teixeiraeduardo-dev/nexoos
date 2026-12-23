package com.nexoos.devpilot.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.devpilot.dto.ErrorSolutionRequest;
import com.nexoos.devpilot.dto.ErrorSolutionResponse;
import com.nexoos.devpilot.service.ErrorSolutionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dev/errors")
@Tag(name = "DevPilot - Erros & Soluções", description = "Base de conhecimento de bugs, mensagens de erro, causas e correções.")
public class ErrorSolutionController {

    private final ErrorSolutionService errorSolutionService;

    public ErrorSolutionController(ErrorSolutionService errorSolutionService) {
        this.errorSolutionService = errorSolutionService;
    }

    @GetMapping
    @Operation(summary = "Listar registros de erros com filtros e busca")
    public ResponseEntity<ApiResponse<List<ErrorSolutionResponse>>> list(
            @RequestParam(required = false) String technology,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) Boolean isVerified,
            @RequestParam(required = false) Long devProjectId,
            @RequestParam(required = false) String query) {
        List<ErrorSolutionResponse> errors = errorSolutionService.list(technology, language, isVerified, devProjectId, query);
        return ResponseEntity.ok(ApiResponse.ok(errors));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter registro de erro por ID")
    public ResponseEntity<ApiResponse<ErrorSolutionResponse>> getById(@PathVariable Long id) {
        ErrorSolutionResponse error = errorSolutionService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(error));
    }

    @PostMapping
    @Operation(summary = "Registrar novo erro e solução")
    public ResponseEntity<ApiResponse<ErrorSolutionResponse>> create(@Valid @RequestBody ErrorSolutionRequest request) {
        ErrorSolutionResponse created = errorSolutionService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Erro e solução registrados com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar registro de erro existente")
    public ResponseEntity<ApiResponse<ErrorSolutionResponse>> update(@PathVariable Long id, @Valid @RequestBody ErrorSolutionRequest request) {
        ErrorSolutionResponse updated = errorSolutionService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Registro atualizado com sucesso.", updated));
    }

    @PatchMapping("/{id}/verify")
    @Operation(summary = "Alternar status verificado do erro")
    public ResponseEntity<ApiResponse<ErrorSolutionResponse>> toggleVerified(@PathVariable Long id) {
        ErrorSolutionResponse updated = errorSolutionService.toggleVerified(id);
        return ResponseEntity.ok(ApiResponse.ok("Status de verificação alterado.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir registro de erro")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        errorSolutionService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Registro excluído com sucesso.", null));
    }
}

