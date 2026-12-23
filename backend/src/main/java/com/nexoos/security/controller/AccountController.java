package com.nexoos.security.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.nexoos.common.dto.ApiResponse;
import com.nexoos.security.dto.AccountRequests.*;
import com.nexoos.security.dto.UserResponse;
import com.nexoos.security.service.AccountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/account")
@Tag(name = "Conta", description = "Configurações da conta conectada.")
public class AccountController {

    private final AccountService accounts;

    public AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    @Operation(summary = "Dados da conta")
    public ResponseEntity<ApiResponse<UserResponse>> get() {
        return ResponseEntity.ok(ApiResponse.ok(accounts.get()));
    }

    @PutMapping("/profile")
    @Operation(summary = "Alterar nome")
    public ResponseEntity<ApiResponse<UserResponse>> profile(@Valid @RequestBody ProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Nome atualizado.", accounts.updateProfile(request)));
    }

    @PutMapping("/avatar")
    @Operation(summary = "Trocar foto de perfil")
    public ResponseEntity<ApiResponse<UserResponse>> avatar(@Valid @RequestBody AvatarRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Foto atualizada.", accounts.setAvatar(request)));
    }

    @DeleteMapping("/avatar")
    @Operation(summary = "Remover foto de perfil")
    public ResponseEntity<ApiResponse<UserResponse>> removeAvatar() {
        return ResponseEntity.ok(ApiResponse.ok("Foto removida.", accounts.removeAvatar()));
    }

    @PostMapping("/password")
    @Operation(summary = "Alterar senha", description = "Exige a senha atual quando a conta tem senha.")
    public ResponseEntity<ApiResponse<UserResponse>> password(@Valid @RequestBody PasswordChangeRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Senha alterada.", accounts.changePassword(request)));
    }

    @PostMapping("/email/code")
    @Operation(summary = "Pedir troca de e-mail", description = "Envia um código de 5 dígitos para o novo e-mail.")
    public ResponseEntity<ApiResponse<Void>> emailCode(@Valid @RequestBody EmailChangeRequest request) {
        accounts.requestEmailChange(request);
        return ResponseEntity.ok(ApiResponse.ok("Enviamos um código para o novo e-mail.", null));
    }

    @PostMapping("/email")
    @Operation(summary = "Confirmar troca de e-mail")
    public ResponseEntity<ApiResponse<UserResponse>> email(@Valid @RequestBody CodeRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("E-mail alterado.", accounts.confirmEmailChange(request)));
    }

    @PutMapping("/preferences")
    @Operation(summary = "Salvar preferências")
    public ResponseEntity<ApiResponse<UserResponse>> preferences(@RequestBody JsonNode preferences) {
        return ResponseEntity.ok(ApiResponse.ok("Preferências salvas.", accounts.savePreferences(preferences)));
    }

    @PostMapping("/delete")
    @Operation(summary = "Excluir conta", description = "Apaga a conta e todos os dados dela neste computador.")
    public ResponseEntity<ApiResponse<Void>> delete(@RequestBody PasswordRequest request,
                                                    HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        accounts.delete(request, httpRequest, httpResponse);
        return ResponseEntity.ok(ApiResponse.ok("Conta excluída.", null));
    }
}
