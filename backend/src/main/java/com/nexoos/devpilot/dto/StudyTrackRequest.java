package com.nexoos.devpilot.dto;

import com.nexoos.devpilot.model.StudyTrackStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public record StudyTrackRequest(
        @NotBlank(message = "O título da trilha de estudo é obrigatório.")
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String title,

        String description,

        @Size(max = 50, message = "A categoria deve ter no máximo 50 caracteres.")
        String category,

        LocalDate targetCompletionDate,

        StudyTrackStatus status,

        List<@jakarta.validation.Valid @jakarta.validation.constraints.NotNull StudyTrackStepRequest> steps
) {
}

