package com.nexoos.security.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.security.dto.*;
import com.nexoos.security.service.AuthService;
import com.nexoos.security.service.GoogleSignInService;
import com.nexoos.security.service.MailService;
import com.nexoos.security.service.RememberService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticação e Setup", description = "Endpoints de verificação de status, criação do primeiro usuário, login e logout.")
public class AuthController {

    /** Recebe somente textos fixos do servidor, nunca parâmetros da requisição. */
    private static final String GOOGLE_PAGE = """
            <!DOCTYPE html>
            <html lang="pt-BR"><head><meta charset="UTF-8"><title>NexoOS</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
            body { min-height: 100vh; margin: 0; display: grid; place-content: center; gap: 8px; padding: 24px; box-sizing: border-box; background: #07141c; color: #f1f6f7; font: 16px/1.5 'Segoe UI', system-ui, sans-serif; text-align: center }
            h1 { margin: 0; font-size: 28px } p { margin: 0; color: #b4c6cc }
            </style>
            </head><body><h1>%s</h1><p>%s</p></body></html>
            """;

    private final AuthService authService;
    private final GoogleSignInService googleSignIn;
    private final RememberService rememberService;
    private final MailService mailService;

    public AuthController(AuthService authService, GoogleSignInService googleSignIn,
                          RememberService rememberService, MailService mailService) {
        this.authService = authService;
        this.googleSignIn = googleSignIn;
        this.rememberService = rememberService;
        this.mailService = mailService;
    }

    @GetMapping("/status")
    @Operation(summary = "Verificar estado da aplicação", description = "Retorna se o sistema já possui o primeiro usuário criado e se o cliente atual está autenticado.")
    public ResponseEntity<ApiResponse<AuthStatusResponse>> getStatus() {
        boolean configured = authService.isConfigured();
        UserResponse user = authService.getCurrentAuthenticatedUser().map(UserResponse::fromEntity).orElse(null);
        return ResponseEntity.ok(ApiResponse.ok(
                new AuthStatusResponse(configured, user != null, googleSignIn.isEnabled(), mailService.isEnabled(), user)));
    }

    @PostMapping({"/register", "/setup"})
    @Operation(summary = "Criar conta", description = "Cria mais uma conta neste computador e abre a sessão dela. /setup é o nome antigo.")
    public ResponseEntity<ApiResponse<NewAccountResponse>> register(
            @Valid @RequestBody SetupRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        NewAccountResponse user = authService.register(request, httpRequest, httpResponse);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Conta criada.", user));
    }

    @GetMapping("/saved-accounts")
    @Operation(summary = "Contas salvas", description = "Contas que podem entrar sem senha neste computador.")
    public ResponseEntity<ApiResponse<java.util.List<SavedAccountResponse>>> savedAccounts(
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        return ResponseEntity.ok(ApiResponse.ok(rememberService.list(httpRequest, httpResponse)));
    }

    @PostMapping("/saved-accounts/{id}/login")
    @Operation(summary = "Entrar com conta salva")
    public ResponseEntity<ApiResponse<UserResponse>> loginSaved(@PathVariable Long id,
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        return ResponseEntity.ok(ApiResponse.ok("Login realizado com sucesso.", authService.loginSaved(id, httpRequest, httpResponse)));
    }

    @DeleteMapping("/saved-accounts/{id}")
    @Operation(summary = "Esquecer conta salva", description = "A conta continua existindo; só deixa de entrar sem senha.")
    public ResponseEntity<ApiResponse<Void>> forgetSaved(@PathVariable Long id,
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        rememberService.forget(id, httpRequest, httpResponse);
        return ResponseEntity.ok(ApiResponse.ok("Conta removida deste computador.", null));
    }

    @PostMapping("/saved-accounts/current")
    @Operation(summary = "Salvar a conta conectada", description = "Passa a entrar sem senha neste computador.")
    public ResponseEntity<ApiResponse<Void>> rememberCurrent(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        var user = authService.getCurrentAuthenticatedUser()
                .orElseThrow(() -> new ResourceNotFoundException("Nenhum usuário autenticado encontrado na sessão atual."));
        rememberService.remember(user, httpRequest, httpResponse);
        return ResponseEntity.ok(ApiResponse.ok("Conta salva neste computador.", null));
    }

    @GetMapping("/saved-accounts/current")
    @Operation(summary = "A conta conectada está salva?")
    public ResponseEntity<ApiResponse<Boolean>> isCurrentRemembered(HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.ok(authService.getCurrentAuthenticatedUser()
                .map(user -> rememberService.isRemembered(user.getId(), httpRequest)).orElse(false)));
    }

    @PostMapping("/password-reset/code")
    @Operation(summary = "Enviar código por e-mail", description = "Envia um código de 5 dígitos para o e-mail da conta, se ela existir.")
    public ResponseEntity<ApiResponse<Void>> resetCode(@Valid @RequestBody AccountRequests.ResetCodeRequest request) {
        authService.sendResetCode(request.email());
        return ResponseEntity.ok(ApiResponse.ok("Se houver uma conta com esse e-mail, o código foi enviado.", null));
    }

    @PostMapping("/password-reset")
    @Operation(summary = "Redefinir senha com o código", description = "Só aprova a nova senha se o código conferir e ainda valer.")
    public ResponseEntity<ApiResponse<UserResponse>> resetPassword(@Valid @RequestBody AccountRequests.ResetPasswordRequest request,
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        return ResponseEntity.ok(ApiResponse.ok("Senha redefinida.", authService.resetPassword(request, httpRequest, httpResponse)));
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

    @PostMapping("/recover")
    @Operation(summary = "Redefinir senha", description = "Define uma nova senha com o código de recuperação, abre a sessão e devolve um novo código.")
    public ResponseEntity<ApiResponse<NewAccountResponse>> recover(
            @Valid @RequestBody RecoverPasswordRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        return ResponseEntity.ok(ApiResponse.ok("Senha redefinida.",
                authService.recoverPassword(request, httpRequest, httpResponse)));
    }

    @PostMapping("/recovery-code")
    @Operation(summary = "Gerar código de recuperação", description = "Substitui o código da conta conectada. O código é exibido uma única vez.")
    public ResponseEntity<ApiResponse<RecoveryCodeResponse>> replaceRecoveryCode(@RequestBody RecoveryCodeRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Código gerado.",
                new RecoveryCodeResponse(authService.replaceRecoveryCode(request.password()))));
    }

    @PostMapping("/google/start")
    @Operation(summary = "Iniciar acesso com Google", description = "Devolve o endereço do Google que deve abrir no navegador do sistema.")
    public ResponseEntity<ApiResponse<GoogleStartResponse>> startGoogle(HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.ok(new GoogleStartResponse(googleSignIn.start(httpRequest))));
    }

    @PostMapping("/google/complete")
    @Operation(summary = "Concluir acesso com Google", description = "Informa o andamento e abre a sessão de quem iniciou o acesso quando o Google confirma a identidade.")
    public ResponseEntity<ApiResponse<GoogleSignInResponse>> completeGoogle(
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        return ResponseEntity.ok(ApiResponse.ok(googleSignIn.complete(httpRequest, httpResponse)));
    }

    @GetMapping(value = "/google/callback", produces = MediaType.TEXT_HTML_VALUE)
    @Operation(summary = "Retorno do Google", description = "Página aberta no navegador do sistema ao fim do acesso.")
    public ResponseEntity<String> googleCallback(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String error) {
        String failure = googleSignIn.callback(state, code, error);
        String page = GOOGLE_PAGE.formatted(
                failure == null ? "Acesso confirmado" : "Não deu certo",
                failure == null ? "Volte para a janela do NexoOS. Esta aba pode ser fechada." : failure + " Volte para a janela do NexoOS.");
        return ResponseEntity.ok()
                .contentType(new MediaType(MediaType.TEXT_HTML, java.nio.charset.StandardCharsets.UTF_8))
                .header("Cache-Control", "no-store")
                .header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'")
                .header("Referrer-Policy", "no-referrer")
                .body(page);
    }

    @GetMapping("/me")
    @Operation(summary = "Perfil do usuário atual", description = "Retorna os dados do usuário autenticado na sessão atual.")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser() {
        return authService.getCurrentAuthenticatedUser()
                .map(user -> ResponseEntity.ok(ApiResponse.ok(UserResponse.fromEntity(user))))
                .orElseThrow(() -> new ResourceNotFoundException("Nenhum usuário autenticado encontrado na sessão atual."));
    }
}
