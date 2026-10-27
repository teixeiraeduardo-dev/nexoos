package com.nexoos.security.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.security.dto.AuthStatusResponse;
import com.nexoos.security.dto.LoginRequest;
import com.nexoos.security.dto.SetupRequest;
import com.nexoos.security.dto.UserResponse;
import com.nexoos.security.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticação e Setup", description = "Endpoints de verificação de status, criação do primeiro usuário, login e logout.")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/status")
    @Operation(summary = "Verificar estado da aplicação", description = "Retorna se o sistema já possui o primeiro usuário criado e se o cliente atual está autenticado.")
    public ResponseEntity<ApiResponse<AuthStatusResponse>> getStatus() {
        AuthStatusResponse status = authService.getAuthStatus();
        return ResponseEntity.ok(ApiResponse.ok(status));
    }

    @PostMapping("/setup")
    @Operation(summary = "Configuração inicial do primeiro usuário", description = "Cria o usuário administrador exclusivo do sistema. Permitido apenas quando nenhum usuário existir na base.")
    public ResponseEntity<ApiResponse<UserResponse>> setup(
            @Valid @RequestBody SetupRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        UserResponse user = authService.setupInitialUser(request, httpRequest, httpResponse);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Usuário inicial criado e autenticado com sucesso.", user));
    }

    @PostMapping("/login")
    @Operation(summary = "Realizar login", description = "Autentica o usuário existente e cria a sessão local segura.")
    public ResponseEntity<ApiResponse<UserResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        UserResponse user = authService.login(request, httpRequest, httpResponse);
        return ResponseEntity.ok(ApiResponse.ok("Login realizado com sucesso.", user));
    }

    @PostMapping("/logout")
    @Operation(summary = "Encerrar sessão", description = "Invalida a sessão do usuário atual e limpa os cookies de autenticação.")
    public ResponseEntity<ApiResponse<Void>> logout(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        authService.logout(httpRequest, httpResponse);
        return ResponseEntity.ok(ApiResponse.ok("Sessão finalizada com sucesso.", null));
    }

    @GetMapping("/me")
    @Operation(summary = "Perfil do usuário atual", description = "Retorna os dados do usuário autenticado na sessão atual.")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser() {
        return authService.getCurrentAuthenticatedUser()
                .map(user -> ResponseEntity.ok(ApiResponse.ok(UserResponse.fromEntity(user))))
                .orElseThrow(() -> new ResourceNotFoundException("Nenhum usuário autenticado encontrado na sessão atual."));
    }
}
