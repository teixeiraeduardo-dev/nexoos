package com.nexoos.security.service;

/** Dados de um id_token já validado, com e-mail verificado pelo Google. */
public record GoogleIdentity(String subject, String email, String name) {
}
