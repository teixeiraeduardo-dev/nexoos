export interface User {
  id: number;
  /** Identificador de entrada: o e-mail (contas antigas podem ter um nome simples). */
  username: string;
  /** Nulo quando a conta antiga ainda não tem e-mail. */
  email: string | null;
  displayName: string;
  /** Foto de perfil como data URL. */
  avatar: string | null;
  /** Preferências da conta em JSON (veja lib/accountPreferences). */
  preferences: string | null;
  role: string;
  createdAt: string;
  /** Falso quando a conta foi criada com o Google e nunca recebeu uma senha. */
  hasPassword: boolean;
  hasRecoveryCode: boolean;
  googleLinked: boolean;
}

/** Conta salva neste computador: entra sem senha. */
export interface SavedAccount {
  id: number;
  displayName: string;
  username: string;
  avatar: string | null;
}

/** Conta recém-criada ou recuperada. O código de recuperação é enviado uma única vez. */
export interface NewAccount extends User {
  recoveryCode: string;
}

export interface AuthStatus {
  configured: boolean;
  authenticated: boolean;
  googleEnabled: boolean;
  /** Verdadeiro quando o envio dos códigos por e-mail está configurado. */
  mailEnabled: boolean;
  user: User | null;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}

export interface SetupPayload {
  username: string;
  displayName: string;
  password: string;
  /** Salva a conta neste computador. */
  remember?: boolean;
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  password: string;
  remember?: boolean;
}

export interface RecoverPayload {
  username: string;
  recoveryCode: string;
  password: string;
}

export interface GoogleSignIn {
  state: 'PENDING' | 'DONE' | 'FAILED';
  message: string | null;
  user: User | null;
  /** Preenchido só quando o acesso criou a conta. */
  recoveryCode: string | null;
}

export interface LoginPayload {
  username: string;
  password: string;
  remember?: boolean;
}
