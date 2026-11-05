package com.nexoos.security.service;

import com.nexoos.common.exception.BusinessException;
import com.nexoos.security.dto.AuthStatusResponse;
import com.nexoos.security.dto.LoginRequest;
import com.nexoos.security.dto.SetupRequest;
import com.nexoos.security.dto.UserResponse;
import com.nexoos.security.model.User;
import com.nexoos.security.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Optional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public boolean isConfigured() {
        return userRepository.count() > 0;
    }

    public AuthStatusResponse getAuthStatus() {
        boolean configured = isConfigured();
        if (!configured) {
            return AuthStatusResponse.notConfigured();
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return AuthStatusResponse.unauthenticated();
        }

        String username = auth.getName();
        return userRepository.findByUsernameIgnoreCase(username)
                .map(u -> AuthStatusResponse.authenticated(UserResponse.fromEntity(u)))
                .orElse(AuthStatusResponse.unauthenticated());
    }

    @Transactional
    public UserResponse setupInitialUser(SetupRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        if (isConfigured()) {
            throw new BusinessException("O sistema já foi configurado. O setup inicial aceita apenas a criação do primeiro usuário.");
        }

        String encodedPassword = passwordEncoder.encode(request.password());
        User user = new User(
                request.username().trim().toLowerCase(java.util.Locale.ROOT),
                encodedPassword,
                request.displayName().trim(),
                "ROLE_ADMIN"
        );

        User savedUser = userRepository.save(user);
        log.info("Primeiro usuário criado com sucesso: {}", savedUser.getUsername());

        // Estabelece sessão autenticada imediatamente após o setup
        setSecuritySession(savedUser, httpRequest, httpResponse);

        return UserResponse.fromEntity(savedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        if (!isConfigured()) {
            throw new BusinessException("O sistema ainda não foi configurado. Execute o setup inicial primeiro.");
        }

        User user = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Usuário ou senha incorretos."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Tentativa de login com senha inválida para usuário: {}", request.username());
            throw new BadCredentialsException("Usuário ou senha incorretos.");
        }

        setSecuritySession(user, httpRequest, httpResponse);
        log.info("Usuário autenticado com sucesso: {}", user.getUsername());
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
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return Optional.empty();
        }
        return userRepository.findByUsernameIgnoreCase(auth.getName());
    }

    private void setSecuritySession(User user, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                user.getUsername(),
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
