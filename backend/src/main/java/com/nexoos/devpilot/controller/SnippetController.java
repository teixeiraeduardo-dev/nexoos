package com.nexoos.devpilot.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.devpilot.dto.SnippetRequest;
import com.nexoos.devpilot.dto.SnippetResponse;
import com.nexoos.devpilot.service.SnippetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dev/snippets")
@Tag(name = "DevPilot - Snippets", description = "Biblioteca de snippets de código reutilizáveis e comandos frequentes.")
public class SnippetController {

    private final SnippetService snippetService;

    public SnippetController(SnippetService snippetService) {
        this.snippetService = snippetService;
    }

    @GetMapping
    @Operation(summary = "Listar snippets com filtros de linguagem, projeto e busca textual")
    public ResponseEntity<ApiResponse<List<SnippetResponse>>> list(
            @RequestParam(required = false) String language,
            @RequestParam(required = false) Long devProjectId,
            @RequestParam(required = false) String query) {
        List<SnippetResponse> snippets = snippetService.list(language, devProjectId, query);
        return ResponseEntity.ok(ApiResponse.ok(snippets));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter snippet por ID")
    public ResponseEntity<ApiResponse<SnippetResponse>> getById(@PathVariable Long id) {
        SnippetResponse snippet = snippetService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(snippet));
    }

    @PostMapping
    @Operation(summary = "Criar novo snippet de código")
    public ResponseEntity<ApiResponse<SnippetResponse>> create(@Valid @RequestBody SnippetRequest request) {
        SnippetResponse created = snippetService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Snippet criado com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar snippet existente")
    public ResponseEntity<ApiResponse<SnippetResponse>> update(@PathVariable Long id, @Valid @RequestBody SnippetRequest request) {
        SnippetResponse updated = snippetService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Snippet atualizado com sucesso.", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir snippet")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        snippetService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Snippet excluído com sucesso.", null));
    }
}

