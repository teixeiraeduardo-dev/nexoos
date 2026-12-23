package com.nexoos.security.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;

/** Usuário autenticado e o código de recuperação, que só é exibido nesta resposta. */
public record NewAccountResponse(@JsonUnwrapped UserResponse user, String recoveryCode) {
}
