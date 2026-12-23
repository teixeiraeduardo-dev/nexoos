package com.nexoos.security.model;

import jakarta.persistence.*;
import java.time.Instant;

/** Código de 5 dígitos enviado por e-mail. Só o hash é guardado. */
@Entity
@Table(name = "verification_codes")
public class VerificationCode {

    public enum Purpose { PASSWORD_RESET, EMAIL_CHANGE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Purpose purpose;

    @Column(name = "code_hash", nullable = false)
    private String codeHash;

    @Column(name = "target_email", length = 60)
    private String targetEmail;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected VerificationCode() {
    }

    public VerificationCode(Long userId, Purpose purpose, String codeHash, String targetEmail, Instant expiresAt) {
        this.userId = userId;
        this.purpose = purpose;
        this.codeHash = codeHash;
        this.targetEmail = targetEmail;
        this.expiresAt = expiresAt;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Purpose getPurpose() { return purpose; }
    public String getCodeHash() { return codeHash; }
    public String getTargetEmail() { return targetEmail; }
    public int getAttempts() { return attempts; }
    public void addAttempt() { attempts++; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getCreatedAt() { return createdAt; }
}
