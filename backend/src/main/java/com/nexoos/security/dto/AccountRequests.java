package com.nexoos.security.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.nio.charset.StandardCharsets;

/** Pedidos de autenticação por código e de configurações da conta. */
public final class AccountRequests {

    private AccountRequests() {
    }

    static boolean fitsBcrypt(String password) {
        return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    public record ResetCodeRequest(
            @NotBlank(message = "Informe o e-mail da conta") @Size(max = 60, message = "E-mail inválido") String email) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "Informe o e-mail da conta") @Size(max = 60, message = "E-mail inválido") String email,
            @NotBlank(message = "Informe o código") @Size(max = 10, message = "Código inválido") String code,
            @NotBlank(message = "A senha é obrigatória") @Size(min = 8, max = 100, message = "A senha deve conter no mínimo 8 caracteres") String password,
            boolean remember) {
        @AssertTrue(message = "A senha deve ter no máximo 72 bytes em UTF-8")
        public boolean isPasswordWithinBcryptLimit() { return fitsBcrypt(password); }
    }

    public record ProfileRequest(
            @NotBlank(message = "O nome é obrigatório") @Size(min = 2, max = 100, message = "O nome deve ter entre 2 e 100 caracteres") String displayName) {
    }

    public record AvatarRequest(@NotBlank(message = "Escolha uma imagem") String avatar) {
    }

    public record PasswordChangeRequest(
            String currentPassword,
            @NotBlank(message = "A nova senha é obrigatória") @Size(min = 8, max = 100, message = "A senha deve conter no mínimo 8 caracteres") String newPassword) {
        @AssertTrue(message = "A senha deve ter no máximo 72 bytes em UTF-8")
        public boolean isPasswordWithinBcryptLimit() { return fitsBcrypt(newPassword); }
    }

    public record EmailChangeRequest(
            @NotBlank(message = "Informe o novo e-mail") @Email(message = "Informe um e-mail válido") @Size(max = 60, message = "O e-mail deve ter até 60 caracteres") String email,
            String currentPassword) {
    }

    public record CodeRequest(@NotBlank(message = "Informe o código") @Size(max = 10, message = "Código inválido") String code) {
    }

    public record PasswordRequest(String password) {
    }
}
