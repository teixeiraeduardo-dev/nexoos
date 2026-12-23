package com.nexoos.security.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "O nome de usuário é obrigatório")
        String username,

        @NotBlank(message = "A senha é obrigatória")
        String password,

        /** Salva a conta neste computador para entrar sem senha. */
        boolean remember
) {
    public LoginRequest(String username, String password) {
        this(username, password, false);
    }

    @jakarta.validation.constraints.AssertTrue(message = "A senha deve ter no máximo 72 bytes em UTF-8")
    public boolean isPasswordWithinBcryptLimit() {
        return password == null || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72;
    }
}
