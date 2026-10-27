import { ApiResponse, ApiError, AuthStatus, LoginPayload, SetupPayload, User } from '../types/auth';

function getCsrfToken(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const csrfToken = getCsrfToken();
  if (csrfToken && options.method && options.method.toUpperCase() !== 'GET') {
    headers.set('X-XSRF-TOKEN', csrfToken);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
    credentials: 'include', // Essencial para envio e recebimento de cookies de sessão
  });

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const errorData = (await response.json()) as ApiError;
      throw errorData;
    }
    throw {
      status: response.status,
      error: response.statusText,
      message: 'Falha na comunicação com o servidor local.',
    } as ApiError;
  }

  if (response.status === 204) {
    return {} as T;
  }

  return isJson ? ((await response.json()) as T) : ({} as T);
}

export const authApi = {
  async getStatus(): Promise<AuthStatus> {
    const res = await apiFetch<ApiResponse<AuthStatus>>('/api/auth/status');
    return res.data;
  },

  async setup(payload: SetupPayload): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async login(payload: LoginPayload): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async logout(): Promise<void> {
    await apiFetch<ApiResponse<void>>('/api/auth/logout', {
      method: 'POST',
    });
  },

  async me(): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/auth/me');
    return res.data;
  },
};
