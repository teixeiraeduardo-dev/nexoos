package com.nexoos.security.service;

import com.nexoos.common.exception.BusinessException;
import com.nexoos.config.TenantConfig;
import com.nexoos.security.dto.AccountRequests.ResetPasswordRequest;
import com.nexoos.security.dto.LoginRequest;
import com.nexoos.security.dto.NewAccountResponse;
import com.nexoos.security.dto.RecoverPasswordRequest;
import com.nexoos.security.dto.SetupRequest;
import com.nexoos.security.dto.UserResponse;
import com.nexoos.security.model.User;
import com.nexoos.security.model.VerificationCode.Purpose;
import com.nexoos.security.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Locale;
import java.util.Optional;

/** Contas locais: quantas o usuário quiser, cada uma com os próprios dados. */
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RememberService rememberService;
    private final VerificationService verification;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       RememberService rememberService, VerificationService verification) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.rememberService = rememberService;
        this.verification = verification;
    }

    public boolean isConfigured() {
        return userRepository.count() > 0;
    }

    static String normalizeLogin(String login) {
        return login.trim().toLowerCase(Locale.ROOT);
    }

    /** Cria uma conta nova a qualquer momento. O e-mail não pode repetir. */
    @Transactional
    public NewAccountResponse register(SetupRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String username = normalizeLogin(request.username());
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new BusinessException("Já existe uma conta com esse e-mail neste computador.");
        }
        User user = new User(username, passwordEncoder.encode(request.password()), request.displayName().trim(), "ROLE_ADMIN");
        NewAccountResponse created = createAccount(user, httpRequest, httpResponse);
        if (request.remember()) rememberService.remember(user, httpRequest, httpResponse);
        return created;
    }

    private NewAccountResponse createAccount(User user, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String recoveryCode = renewRecoveryCode(user);
        User savedUser;
        try {
            savedUser = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException("Já existe uma conta com esse e-mail neste computador.");
        }
        log.info("Conta criada: {}", savedUser.getId());
        setSecuritySession(savedUser, httpRequest, httpResponse);
        return new NewAccountResponse(UserResponse.fromEntity(savedUser), recoveryCode);
    }

    private String renewRecoveryCode(User user) {
        String code = RecoveryCodes.generate();
        user.setRecoveryCodeHash(passwordEncoder.encode(RecoveryCodes.normalize(code)));
        return code;
    }

    /** Troca a senha com o código de recuperação. O código usado deixa de valer e outro é devolvido. */
    @Transactional
    public NewAccountResponse recoverPassword(RecoverPasswordRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .filter(found -> found.getRecoveryCodeHash() != null && passwordEncoder.matches(
                        RecoveryCodes.normalize(request.recoveryCode()), found.getRecoveryCodeHash()))
                .orElseThrow(() -> new BusinessException("E-mail ou código de recuperação incorretos."));
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPasswordSet(true);
        String recoveryCode = renewRecoveryCode(user);
        userRepository.save(user);
        rememberService.forgetEverywhere(user.getId());
        setSecuritySession(user, httpRequest, httpResponse);
        log.info("Senha redefinida com código de recuperação.");
        return new NewAccountResponse(UserResponse.fromEntity(user), recoveryCode);
    }

    /** Envia o código de 5 dígitos. A resposta é igual exista ou não a conta. */
    public void sendResetCode(String email) {
        Optional<User> user = userRepository.findByUsernameIgnoreCase(normalizeLogin(email))
                .filter(found -> found.getEmail() != null);
        if (user.isEmpty()) {
            log.info("Pedido de código para e-mail sem conta.");
            return;
        }
        verification.issue(user.get().getId(), Purpose.PASSWORD_RESET, user.get().getEmail(), null);
    }

    /** Aprova a nova senha somente com o código certo e ainda válido. */
    @Transactional
    public UserResponse resetPassword(ResetPasswordRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = userRepository.findByUsernameIgnoreCase(normalizeLogin(request.email()))
                .orElseThrow(() -> new BusinessException("Código expirado ou inexistente. Peça um novo código."));
        verification.consume(user.getId(), Purpose.PASSWORD_RESET, request.code());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPasswordSet(true);
        userRepository.save(user);
        rememberService.forgetEverywhere(user.getId());
        setSecuritySession(user, httpRequest, httpResponse);
        if (request.remember()) rememberService.remember(user, httpRequest, httpResponse);
        log.info("Senha redefinida com código enviado por e-mail.");
        return UserResponse.fromEntity(user);
    }

    /** Gera um novo código para a conta conectada, depois de conferir a senha atual. */
    @Transactional
    public String replaceRecoveryCode(String password) {
        User user = getCurrentAuthenticatedUser()
                .orElseThrow(() -> new BusinessException("Entre na sua conta para gerar um código."));
        if (user.isPasswordSet() && (password == null || !passwordEncoder.matches(password, user.getPasswordHash()))) {
            throw new BusinessException("Senha atual incorreta.");
        }
        String recoveryCode = renewRecoveryCode(user);
        userRepository.save(user);
        return recoveryCode;
    }

    /**
     * Entra com uma identidade confirmada pelo Google: pelo vínculo, pelo mesmo e-mail ainda sem vínculo,
     * ou criando uma conta nova.
     */
    @Transactional
    public NewAccountResponse loginWithGoogle(GoogleIdentity identity, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String email = normalizeLogin(identity.email());
        Optional<User> existing = userRepository.findByGoogleSubject(identity.subject())
                .or(() -> userRepository.findByUsernameIgnoreCase(email).filter(found -> found.getGoogleSubject() == null));
        if (existing.isEmpty()) {
            if (userRepository.existsByUsernameIgnoreCase(email)) {
                throw new BusinessException("Esse e-mail já está ligado a outra conta Google neste computador.");
            }
            if (email.length() > 60) {
                throw new BusinessException("O e-mail dessa conta Google passa de 60 caracteres. Crie a conta com outro e-mail.");
            }
            String name = identity.name() == null ? "" : identity.name().trim();
            if (name.length() < 2) name = email;
            // Senha aleatória descartada: só o Google, o código por e-mail ou o de recuperação abrem esta conta.
            User user = new User(email, passwordEncoder.encode(RecoveryCodes.generate()),
                    name.substring(0, Math.min(name.length(), 100)), "ROLE_ADMIN");
            user.setPasswordSet(false);
            user.setGoogleSubject(identity.subject());
            return createAccount(user, httpRequest, httpResponse);
        }
        User user = existing.get();
        if (user.getGoogleSubject() == null) {
            user.setGoogleSubject(identity.subject());
            userRepository.save(user);
        }
        setSecuritySession(user, httpRequest, httpResponse);
        log.info("Usuário autenticado com Google.");
        return new NewAccountResponse(UserResponse.fromEntity(user), null);
    }

    @Transactional
    public UserResponse login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("E-mail ou senha incorretos."));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Tentativa de login com senha inválida.");
            throw new BadCredentialsException("E-mail ou senha incorretos.");
        }
        setSecuritySession(user, httpRequest, httpResponse);
        if (request.remember()) rememberService.remember(user, httpRequest, httpResponse);
        log.info("Usuário autenticado: {}", user.getId());
        return UserResponse.fromEntity(user);
    }

    /** Entra numa conta salva neste computador, sem senha. */
    @Transactional
    public UserResponse loginSaved(Long userId, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = rememberService.use(userId, httpRequest, httpResponse)
                .orElseThrow(() -> new BadCredentialsException("Essa conta não está mais salva. Entre com a senha."));
        setSecuritySession(user, httpRequest, httpResponse);
        return UserResponse.fromEntity(user);
    }

    public void logout(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        org.springframework.security.web.csrf.CookieCsrfTokenRepository.withHttpOnlyFalse().saveToken(null, request, response);
        response.addHeader("Set-Cookie", org.springframework.http.ResponseCookie.from("NEXOOS_SESSION", "")
                .path("/").httpOnly(true).sameSite("Lax").secure(request.isSecure()).maxAge(0).build().toString());
        log.info("Sessão finalizada via logout.");
    }

    public Optional<User> getCurrentAuthenticatedUser() {
        Long id = TenantConfig.currentAccountId();
        return TenantConfig.NO_ACCOUNT.equals(id) ? Optional.empty() : userRepository.findById(id);
    }

    /** O nome da autenticação é o id: trocar o e-mail não derruba a sessão e separa os dados por conta. */
    private void setSecuritySession(User user, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                String.valueOf(user.getId()),
                null,
                Collections.singletonList(new SimpleGrantedAuthority(user.getRole()))
        );

        if (httpRequest.getSession(false) != null) httpRequest.changeSessionId();
        var csrfRepository = org.springframework.security.web.csrf.CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.saveToken(csrfRepository.generateToken(httpRequest), httpRequest, httpResponse);

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);
    }
}
