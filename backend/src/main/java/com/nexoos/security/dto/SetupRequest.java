package com.nexoos.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SetupRequest(
        @NotBlank(message = "O nome de usuário é obrigatório")
        @Size(min = 3, max = 50, message = "O nome de usuário deve ter entre 3 e 50 caracteres")
        @Pattern(regexp = "^[a-zA-Z0-9_.-]+$", message = "O nome de usuário deve conter apenas letras, números, pontos, hífens ou underlines")
        String username,

        @NotBlank(message = "O nome de exibição é obrigatório")
        @Size(min = 2, max = 100, message = "O nome de exibição deve ter entre 2 e 100 caracteres")
        String displayName,

        @NotBlank(message = "A senha é obrigatória")
        @Size(min = 8, max = 100, message = "A senha deve conter no mínimo 8 caracteres")
        String password
) {
    @jakarta.validation.constraints.AssertTrue(message = "A senha deve ter no máximo 72 bytes em UTF-8")
    public boolean isPasswordWithinBcryptLimit() {
        return password == null || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72;
    }
}
