package com.nexoos.security.dto;

public record AuthStatusResponse(
        boolean configured,
        boolean authenticated,
        UserResponse user
) {
    public static AuthStatusResponse notConfigured() {
        return new AuthStatusResponse(false, false, null);
    }

    public static AuthStatusResponse unauthenticated() {
        return new AuthStatusResponse(true, false, null);
    }

    public static AuthStatusResponse authenticated(UserResponse user) {
        return new AuthStatusResponse(true, true, user);
    }
}
