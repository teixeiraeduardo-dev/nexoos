package com.nexoos.tasks.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.common.model.Priority;
import com.nexoos.common.model.TaskStatus;
import com.nexoos.tasks.dto.TaskRequest;
import com.nexoos.tasks.dto.TaskResponse;
import com.nexoos.tasks.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@Tag(name = "Tarefas", description = "Operações CRUD completas, filtros e alternância de conclusão de tarefas.")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    @Operation(summary = "Listar tarefas com filtros e busca")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> list(
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Long goalId,
            @RequestParam(required = false) String query) {
        List<TaskResponse> tasks = taskService.list(status, priority, projectId, goalId, query);
        return ResponseEntity.ok(ApiResponse.ok(tasks));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter tarefa por ID")
    public ResponseEntity<ApiResponse<TaskResponse>> getById(@PathVariable Long id) {
        TaskResponse task = taskService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(task));
    }

    @PostMapping
    @Operation(summary = "Criar nova tarefa")
    public ResponseEntity<ApiResponse<TaskResponse>> create(@Valid @RequestBody TaskRequest request) {
        TaskResponse created = taskService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Tarefa criada com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar tarefa existente")
    public ResponseEntity<ApiResponse<TaskResponse>> update(@PathVariable Long id, @Valid @RequestBody TaskRequest request) {
        TaskResponse updated = taskService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Tarefa atualizada com sucesso.", updated));
    }

    @PatchMapping("/{id}/toggle")
    @Operation(summary = "Alternar conclusão da tarefa (concluir/reabrir)")
    public ResponseEntity<ApiResponse<TaskResponse>> toggleComplete(@PathVariable Long id) {
        TaskResponse toggled = taskService.toggleComplete(id);
        return ResponseEntity.ok(ApiResponse.ok("Status da tarefa alterado com sucesso.", toggled));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir tarefa")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        taskService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Tarefa excluída com sucesso.", null));
    }
}
