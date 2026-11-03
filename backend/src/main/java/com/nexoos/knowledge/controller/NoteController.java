package com.nexoos.knowledge.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.knowledge.dto.*;
import com.nexoos.knowledge.model.RelationTargetType;
import com.nexoos.knowledge.service.NoteService;
import com.nexoos.tasks.dto.TaskResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/notes")
@Tag(name = "Second Brain - Notas", description = "Gestão de notas em markdown, tags, favoritos e relações polimórficas.")
public class NoteController {

    private final NoteService noteService;

    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @GetMapping
    @Operation(summary = "Listar notas com filtros por arquivada, favorita, tag e busca textual")
    public ResponseEntity<ApiResponse<List<NoteResponse>>> list(
            @RequestParam(required = false) Boolean isArchived,
            @RequestParam(required = false) Boolean isFavorite,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String query) {
        List<NoteResponse> notes = noteService.list(isArchived, isFavorite, tag, query);
        return ResponseEntity.ok(ApiResponse.ok(notes));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter nota por ID com tags e relações")
    public ResponseEntity<ApiResponse<NoteResponse>> getById(@PathVariable Long id) {
        NoteResponse note = noteService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(note));
    }

    @PostMapping
    @Operation(summary = "Criar nova nota de conhecimento")
    public ResponseEntity<ApiResponse<NoteResponse>> create(@Valid @RequestBody NoteRequest request) {
        NoteResponse created = noteService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Nota criada com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar nota existente")
    public ResponseEntity<ApiResponse<NoteResponse>> update(@PathVariable Long id, @Valid @RequestBody NoteRequest request) {
        NoteResponse updated = noteService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Nota atualizada com sucesso.", updated));
    }

    @PatchMapping("/{id}/favorite")
    @Operation(summary = "Alternar status de favorito da nota")
    public ResponseEntity<ApiResponse<NoteResponse>> toggleFavorite(@PathVariable Long id) {
        NoteResponse toggled = noteService.toggleFavorite(id);
        return ResponseEntity.ok(ApiResponse.ok("Status de favorito alterado.", toggled));
    }

    @PatchMapping("/{id}/archive")
    @Operation(summary = "Alternar status de arquivamento da nota")
    public ResponseEntity<ApiResponse<NoteResponse>> toggleArchive(@PathVariable Long id) {
        NoteResponse toggled = noteService.toggleArchive(id);
        return ResponseEntity.ok(ApiResponse.ok("Status de arquivamento alterado.", toggled));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir nota permanentemente")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        noteService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Nota excluída com sucesso.", null));
    }

    @GetMapping("/tags")
    @Operation(summary = "Listar todas as tags distintas em uso")
    public ResponseEntity<ApiResponse<List<String>>> getAllTags() {
        List<String> tags = noteService.getAllTags();
        return ResponseEntity.ok(ApiResponse.ok(tags));
    }

    @GetMapping("/related")
    @Operation(summary = "Buscar notas relacionadas a uma tarefa, projeto ou meta")
    public ResponseEntity<ApiResponse<List<NoteResponse>>> getRelated(
            @RequestParam RelationTargetType targetType,
            @RequestParam Long targetId) {
        List<NoteResponse> notes = noteService.getRelatedNotes(targetType, targetId);
        return ResponseEntity.ok(ApiResponse.ok(notes));
    }

    @PostMapping("/{id}/create-task")
    @Operation(summary = "Criar tarefa a partir de uma nota preservando contexto")
    public ResponseEntity<ApiResponse<TaskResponse>> createTaskFromNote(
            @PathVariable Long id,
            @RequestBody(required = false) CreateTaskFromNoteRequest request) {
        TaskResponse task = noteService.createTaskFromNote(id, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Tarefa criada a partir da nota com sucesso.", task));
    }

    @GetMapping("/{id}/export")
    @Operation(summary = "Exportar nota no formato Markdown (.md)")
    public ResponseEntity<byte[]> exportMarkdown(@PathVariable Long id) {
        NoteExportResponse export = noteService.exportMarkdown(id);
        byte[] bytes = export.markdownContent().getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + export.filename() + "\"")
                .contentType(MediaType.parseMediaType("text/markdown; charset=UTF-8"))
                .body(bytes);
    }
}
