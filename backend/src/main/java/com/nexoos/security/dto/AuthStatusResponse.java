package com.nexoos.security.dto;

public record AuthStatusResponse(
        boolean configured,
        boolean authenticated,
        boolean googleEnabled,
        boolean mailEnabled,
        UserResponse user
) {
}
