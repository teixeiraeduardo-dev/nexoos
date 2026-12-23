package com.nexoos.security.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SetupRequest(
        @NotBlank(message = "O e-mail é obrigatório")
        @Size(min = 3, max = 60, message = "O e-mail deve ter entre 3 e 60 caracteres")
        // Nomes de usuário simples continuam aceitos por compatibilidade.
        @Pattern(regexp = "^[a-zA-Z0-9_.-]+$|^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)+$", message = "Informe um e-mail válido")
        String username,

        @NotBlank(message = "O nome de exibição é obrigatório")
        @Size(min = 2, max = 100, message = "O nome de exibição deve ter entre 2 e 100 caracteres")
        String displayName,

        @NotBlank(message = "A senha é obrigatória")
        @Size(min = 8, max = 100, message = "A senha deve conter no mínimo 8 caracteres")
        String password,

        /** Salva a conta neste computador para entrar sem senha. */
        boolean remember
) {
    public SetupRequest(String username, String displayName, String password) {
        this(username, displayName, password, false);
    }

    @jakarta.validation.constraints.AssertTrue(message = "A senha deve ter no máximo 72 bytes em UTF-8")
    public boolean isPasswordWithinBcryptLimit() {
        return password == null || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72;
    }
}
