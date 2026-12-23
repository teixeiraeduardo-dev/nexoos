package com.nexoos.security.dto;

/** Andamento do acesso com Google. {@code recoveryCode} só existe quando a conta acabou de ser criada. */
public record GoogleSignInResponse(State state, String message, UserResponse user, String recoveryCode) {
    public enum State { PENDING, DONE, FAILED }

    public static GoogleSignInResponse pending() {
        return new GoogleSignInResponse(State.PENDING, null, null, null);
    }

    public static GoogleSignInResponse failed(String message) {
        return new GoogleSignInResponse(State.FAILED, message, null, null);
    }

    public static GoogleSignInResponse done(NewAccountResponse account) {
        return new GoogleSignInResponse(State.DONE, null, account.user(), account.recoveryCode());
    }
}
