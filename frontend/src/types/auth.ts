export interface User {
  id: number;
  username: string;
  displayName: string;
  role: string;
  createdAt: string;
}

export interface AuthStatus {
  configured: boolean;
  authenticated: boolean;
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
}

export interface LoginPayload {
  username: string;
  password: string;
}
