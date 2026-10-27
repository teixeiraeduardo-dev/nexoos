package com.nexoos.security.dto;

import com.nexoos.security.model.User;
import java.time.Instant;

public record UserResponse(
        Long id,
        String username,
        String displayName,
        String role,
        Instant createdAt
) {
    public static UserResponse fromEntity(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
