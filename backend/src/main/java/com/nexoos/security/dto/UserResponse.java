package com.nexoos.security.dto;

import com.nexoos.security.model.User;
import java.time.Instant;

public record UserResponse(
        Long id,
        String username,
        String email,
        String displayName,
        String avatar,
        String preferences,
        String role,
        Instant createdAt,
        boolean hasPassword,
        boolean hasRecoveryCode,
        boolean googleLinked
) {
    public static UserResponse fromEntity(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getDisplayName(),
                user.getAvatar(),
                user.getPreferences(),
                user.getRole(),
                user.getCreatedAt(),
                user.isPasswordSet(),
                user.getRecoveryCodeHash() != null,
                user.getGoogleSubject() != null
        );
    }
}
