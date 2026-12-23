package com.nexoos.habits.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.habits.dto.HabitLogResponse;
import com.nexoos.habits.dto.HabitRequest;
import com.nexoos.habits.dto.HabitResponse;
import com.nexoos.habits.service.HabitService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/habits")
@Tag(name = "Hábitos", description = "CRUD de hábitos com histórico diário, sequências e check-in por data.")
public class HabitController {

    private final HabitService habitService;

    public HabitController(HabitService habitService) {
        this.habitService = habitService;
    }

    @GetMapping
    @Operation(summary = "Listar hábitos ativos com sequências e progresso semanal")
    public ResponseEntity<ApiResponse<List<HabitResponse>>> listActive() {
        List<HabitResponse> habits = habitService.listActive();
        return ResponseEntity.ok(ApiResponse.ok(habits));
    }

    @GetMapping("/all")
    @Operation(summary = "Listar todos os hábitos (incluindo arquivados)")
    public ResponseEntity<ApiResponse<List<HabitResponse>>> listAll() {
        List<HabitResponse> habits = habitService.listAll();
        return ResponseEntity.ok(ApiResponse.ok(habits));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter hábito por ID")
    public ResponseEntity<ApiResponse<HabitResponse>> getById(@PathVariable Long id) {
        HabitResponse habit = habitService.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(habit));
    }

    @PostMapping
    @Operation(summary = "Criar novo hábito")
    public ResponseEntity<ApiResponse<HabitResponse>> create(@Valid @RequestBody HabitRequest request) {
        HabitResponse created = habitService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created("Hábito criado com sucesso.", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar hábito existente")
    public ResponseEntity<ApiResponse<HabitResponse>> update(@PathVariable Long id, @Valid @RequestBody HabitRequest request) {
        HabitResponse updated = habitService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Hábito atualizado com sucesso.", updated));
    }

    @PatchMapping("/{id}/archive")
    @Operation(summary = "Alternar arquivamento do hábito")
    public ResponseEntity<ApiResponse<HabitResponse>> toggleArchive(@PathVariable Long id) {
        HabitResponse toggled = habitService.toggleArchive(id);
        return ResponseEntity.ok(ApiResponse.ok("Status de arquivamento alterado.", toggled));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir hábito permanentemente")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        habitService.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Hábito excluído com sucesso.", null));
    }

    // --- Check-In / Toggle Day ---

    @PostMapping("/{id}/toggle/{date}")
    @Operation(summary = "Marcar/desmarcar conclusão do hábito em uma data específica")
    public ResponseEntity<ApiResponse<HabitLogResponse>> toggleDay(
            @PathVariable Long id,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        HabitLogResponse result = habitService.toggleDay(id, date);
        if (result == null) {
            return ResponseEntity.ok(ApiResponse.ok("Dia desmarcado com sucesso.", null));
        }
        return ResponseEntity.ok(ApiResponse.ok("Dia marcado com sucesso.", result));
    }

    // --- History / Logs ---

    @GetMapping("/{id}/logs")
    @Operation(summary = "Obter histórico de um hábito em um intervalo de datas")
    public ResponseEntity<ApiResponse<List<HabitLogResponse>>> getLogs(
            @PathVariable Long id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        List<HabitLogResponse> logs = habitService.getLogsForRange(id, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.ok(logs));
    }
}
