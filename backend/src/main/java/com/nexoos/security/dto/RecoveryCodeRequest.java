package com.nexoos.security.dto;

/** Senha atual; dispensada em contas criadas com Google que ainda não têm senha. */
public record RecoveryCodeRequest(String password) {
}
