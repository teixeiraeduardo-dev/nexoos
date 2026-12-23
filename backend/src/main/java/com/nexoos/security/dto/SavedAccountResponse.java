package com.nexoos.security.dto;

import com.nexoos.security.model.User;

/** Conta salva neste computador, para escolher com qual entrar. */
public record SavedAccountResponse(Long id, String displayName, String username, String avatar) {
    public static SavedAccountResponse fromEntity(User user) {
        return new SavedAccountResponse(user.getId(), user.getDisplayName(), user.getUsername(), user.getAvatar());
    }
}
