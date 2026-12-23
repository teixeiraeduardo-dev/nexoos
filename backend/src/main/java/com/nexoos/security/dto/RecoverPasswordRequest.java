package com.nexoos.security.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.nio.charset.StandardCharsets;

public record RecoverPasswordRequest(
        @NotBlank(message = "Informe o e-mail ou usuário da conta")
        @Size(max = 60, message = "O e-mail deve ter até 60 caracteres")
        String username,

        @NotBlank(message = "Informe o código de recuperação")
        @Size(max = 60, message = "O código de recuperação é inválido")
        String recoveryCode,

        @NotBlank(message = "A senha é obrigatória")
        @Size(min = 8, max = 100, message = "A senha deve conter no mínimo 8 caracteres")
        String password
) {
    @AssertTrue(message = "A senha deve ter no máximo 72 bytes em UTF-8")
    public boolean isPasswordWithinBcryptLimit() {
        return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
