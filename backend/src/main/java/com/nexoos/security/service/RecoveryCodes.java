package com.nexoos.security.service;

import java.security.SecureRandom;
import java.util.Locale;

/** Códigos de 100 bits, sem caracteres ambíguos (I, L, O, U), no formato XXXXX-XXXXX-XXXXX-XXXXX. */
final class RecoveryCodes {

    private static final String ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private static final SecureRandom RANDOM = new SecureRandom();

    private RecoveryCodes() {
    }

    static String generate() {
        StringBuilder code = new StringBuilder(23);
        for (int i = 0; i < 20; i++) {
            if (i > 0 && i % 5 == 0) code.append('-');
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }

    /** Ignora hífens, espaços e caixa, e aceita as trocas comuns de leitura. */
    static String normalize(String code) {
        return code.toUpperCase(Locale.ROOT).replaceAll("[^0-9A-Z]", "")
                .replace('O', '0').replace('I', '1').replace('L', '1');
    }
}
