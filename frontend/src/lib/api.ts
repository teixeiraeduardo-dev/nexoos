import { ApiResponse, ApiError, AuthStatus, GoogleSignIn, LoginPayload, NewAccount, RecoverPayload, ResetPasswordPayload, SavedAccount, SetupPayload, User } from '../types/auth';

function getCsrfToken(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  let csrfToken = getCsrfToken();
  if (!csrfToken && options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
    await apiFetch('/api/auth/status');
    csrfToken = getCsrfToken();
  }
  if (csrfToken && options.method && options.method.toUpperCase() !== 'GET') {
    headers.set('X-XSRF-TOKEN', csrfToken);
  }

  let response: Response;
  try {
    response = await fetch(endpoint, { ...options, headers, credentials: 'include' });
  } catch {
    const message = 'Não foi possível conectar ao servidor local. Verifique se o NexoOS está em execução.';
    window.dispatchEvent(new CustomEvent('nexoos:error', { detail: message }));
    throw { status: 0, message } as ApiError;
  }
  if (response.status === 401 && !endpoint.startsWith('/api/auth/')) {
    window.dispatchEvent(new Event('nexoos:session-expired'));
  }
  if (response.status >= 500) {
    window.dispatchEvent(new CustomEvent('nexoos:error', { detail: 'A operação falhou. Recarregue a tela e tente novamente.' }));
  }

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

  async setup(payload: SetupPayload): Promise<NewAccount> {
    const res = await apiFetch<ApiResponse<NewAccount>>('/api/auth/register', {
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

  async recover(payload: RecoverPayload): Promise<NewAccount> {
    const res = await apiFetch<ApiResponse<NewAccount>>('/api/auth/recover', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  /** Troca o código de recuperação da conta conectada. */
  async replaceRecoveryCode(password: string): Promise<string> {
    const res = await apiFetch<ApiResponse<{ recoveryCode: string }>>('/api/auth/recovery-code', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    return res.data.recoveryCode;
  },

  /** Endereço do Google que deve abrir no navegador do sistema. */
  async startGoogle(): Promise<string> {
    const res = await apiFetch<ApiResponse<{ authorizationUrl: string }>>('/api/auth/google/start', { method: 'POST' });
    return res.data.authorizationUrl;
  },

  async completeGoogle(): Promise<GoogleSignIn> {
    const res = await apiFetch<ApiResponse<GoogleSignIn>>('/api/auth/google/complete', { method: 'POST' });
    return res.data;
  },

  async logout(): Promise<void> {
    await apiFetch<ApiResponse<void>>('/api/auth/logout', {
      method: 'POST',
    });
  },

  /** Contas salvas neste computador. */
  async savedAccounts(): Promise<SavedAccount[]> {
    const res = await apiFetch<ApiResponse<SavedAccount[]>>('/api/auth/saved-accounts');
    return res.data;
  },

  async loginSaved(id: number): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>(`/api/auth/saved-accounts/${id}/login`, { method: 'POST' });
    return res.data;
  },

  async forgetSaved(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/auth/saved-accounts/${id}`, { method: 'DELETE' });
  },

  async isCurrentSaved(): Promise<boolean> {
    const res = await apiFetch<ApiResponse<boolean>>('/api/auth/saved-accounts/current');
    return res.data;
  },

  async saveCurrent(): Promise<void> {
    await apiFetch<ApiResponse<void>>('/api/auth/saved-accounts/current', { method: 'POST' });
  },

  /** Envia o código de 5 dígitos para o e-mail da conta. */
  async sendResetCode(email: string): Promise<void> {
    await apiFetch<ApiResponse<void>>('/api/auth/password-reset/code', { method: 'POST', body: JSON.stringify({ email }) });
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/auth/password-reset', { method: 'POST', body: JSON.stringify(payload) });
    return res.data;
  },

  async me(): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/auth/me');
    return res.data;
  },
};

// --- Conta conectada ---

export const accountApi = {
  async updateProfile(displayName: string): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/account/profile', { method: 'PUT', body: JSON.stringify({ displayName }) });
    return res.data;
  },
  async setAvatar(avatar: string): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/account/avatar', { method: 'PUT', body: JSON.stringify({ avatar }) });
    return res.data;
  },
  async removeAvatar(): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/account/avatar', { method: 'DELETE' });
    return res.data;
  },
  async changePassword(currentPassword: string, newPassword: string): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/account/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
    return res.data;
  },
  async requestEmailChange(email: string, currentPassword: string): Promise<void> {
    await apiFetch<ApiResponse<void>>('/api/account/email/code', { method: 'POST', body: JSON.stringify({ email, currentPassword }) });
  },
  async confirmEmailChange(code: string): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/account/email', { method: 'POST', body: JSON.stringify({ code }) });
    return res.data;
  },
  async savePreferences(preferences: object): Promise<User> {
    const res = await apiFetch<ApiResponse<User>>('/api/account/preferences', { method: 'PUT', body: JSON.stringify(preferences) });
    return res.data;
  },
  async deleteAccount(password: string): Promise<void> {
    await apiFetch<ApiResponse<void>>('/api/account/delete', { method: 'POST', body: JSON.stringify({ password }) });
  },
};

// --- LifeOS APIs ---

import type {
  Task,
  TaskRequest,
  Project,
  ProjectRequest,
  Goal,
  GoalRequest,
  Milestone,
  Habit,
  HabitRequest,
  HabitLog,
  WeeklyReview,
  WeeklyReviewRequest,
  DashboardData,
  TaskStatus,
  Priority,
  ProjectStatus,
  GoalHorizon,
  GoalStatus,
} from '../types/lifeos';

export const tasksApi = {
  async list(params?: {
    status?: TaskStatus;
    priority?: Priority;
    projectId?: number;
    goalId?: number;
    query?: string;
  }): Promise<Task[]> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.priority) searchParams.set('priority', params.priority);
    if (params?.projectId) searchParams.set('projectId', params.projectId.toString());
    if (params?.goalId) searchParams.set('goalId', params.goalId.toString());
    if (params?.query) searchParams.set('query', params.query);
    const qs = searchParams.toString();
    const res = await apiFetch<ApiResponse<Task[]>>(`/api/tasks${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getById(id: number): Promise<Task> {
    const res = await apiFetch<ApiResponse<Task>>(`/api/tasks/${id}`);
    return res.data;
  },

  async create(payload: TaskRequest): Promise<Task> {
    const res = await apiFetch<ApiResponse<Task>>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: TaskRequest): Promise<Task> {
    const res = await apiFetch<ApiResponse<Task>>(`/api/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleComplete(id: number): Promise<Task> {
    const res = await apiFetch<ApiResponse<Task>>(`/api/tasks/${id}/toggle`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};

export const projectsApi = {
  async list(params?: { status?: ProjectStatus; priority?: Priority; query?: string }): Promise<Project[]> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.priority) searchParams.set('priority', params.priority);
    if (params?.query) searchParams.set('query', params.query);
    const qs = searchParams.toString();
    const res = await apiFetch<ApiResponse<Project[]>>(`/api/projects${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getById(id: number): Promise<Project> {
    const res = await apiFetch<ApiResponse<Project>>(`/api/projects/${id}`);
    return res.data;
  },

  async create(payload: ProjectRequest): Promise<Project> {
    const res = await apiFetch<ApiResponse<Project>>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: ProjectRequest): Promise<Project> {
    const res = await apiFetch<ApiResponse<Project>>(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/projects/${id}`, {
      method: 'DELETE',
    });
  },

  async addMilestone(projectId: number, payload: { title: string; dueDate?: string }): Promise<Milestone> {
    const res = await apiFetch<ApiResponse<Milestone>>(`/api/projects/${projectId}/milestones`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleMilestone(projectId: number, milestoneId: number): Promise<Milestone> {
    const res = await apiFetch<ApiResponse<Milestone>>(`/api/projects/${projectId}/milestones/${milestoneId}/toggle`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async deleteMilestone(projectId: number, milestoneId: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/projects/${projectId}/milestones/${milestoneId}`, {
      method: 'DELETE',
    });
  },
};

export const goalsApi = {
  async list(params?: { horizon?: GoalHorizon; status?: GoalStatus }): Promise<Goal[]> {
    const searchParams = new URLSearchParams();
    if (params?.horizon) searchParams.set('horizon', params.horizon);
    if (params?.status) searchParams.set('status', params.status);
    const qs = searchParams.toString();
    const res = await apiFetch<ApiResponse<Goal[]>>(`/api/goals${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getById(id: number): Promise<Goal> {
    const res = await apiFetch<ApiResponse<Goal>>(`/api/goals/${id}`);
    return res.data;
  },

  async create(payload: GoalRequest): Promise<Goal> {
    const res = await apiFetch<ApiResponse<Goal>>('/api/goals', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: GoalRequest): Promise<Goal> {
    const res = await apiFetch<ApiResponse<Goal>>(`/api/goals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/goals/${id}`, {
      method: 'DELETE',
    });
  },

  async addMilestone(goalId: number, payload: { title: string; dueDate?: string }): Promise<Milestone> {
    const res = await apiFetch<ApiResponse<Milestone>>(`/api/goals/${goalId}/milestones`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleMilestone(goalId: number, milestoneId: number): Promise<Milestone> {
    const res = await apiFetch<ApiResponse<Milestone>>(`/api/goals/${goalId}/milestones/${milestoneId}/toggle`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async deleteMilestone(goalId: number, milestoneId: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/goals/${goalId}/milestones/${milestoneId}`, {
      method: 'DELETE',
    });
  },
};

export const habitsApi = {
  async listActive(): Promise<Habit[]> {
    const res = await apiFetch<ApiResponse<Habit[]>>('/api/habits');
    return res.data;
  },

  async listAll(): Promise<Habit[]> {
    const res = await apiFetch<ApiResponse<Habit[]>>('/api/habits/all');
    return res.data;
  },

  async getById(id: number): Promise<Habit> {
    const res = await apiFetch<ApiResponse<Habit>>(`/api/habits/${id}`);
    return res.data;
  },

  async create(payload: HabitRequest): Promise<Habit> {
    const res = await apiFetch<ApiResponse<Habit>>('/api/habits', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: HabitRequest): Promise<Habit> {
    const res = await apiFetch<ApiResponse<Habit>>(`/api/habits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleArchive(id: number): Promise<Habit> {
    const res = await apiFetch<ApiResponse<Habit>>(`/api/habits/${id}/archive`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/habits/${id}`, {
      method: 'DELETE',
    });
  },

  async toggleDay(habitId: number, date: string): Promise<HabitLog | null> {
    const res = await apiFetch<ApiResponse<HabitLog | null>>(`/api/habits/${habitId}/toggle/${date}`, {
      method: 'POST',
    });
    return res.data;
  },

  async getLogs(habitId: number, startDate: string, endDate: string): Promise<HabitLog[]> {
    const res = await apiFetch<ApiResponse<HabitLog[]>>(
      `/api/habits/${habitId}/logs?startDate=${startDate}&endDate=${endDate}`
    );
    return res.data;
  },
};

export const dashboardApi = {
  async getDashboard(): Promise<DashboardData> {
    const res = await apiFetch<ApiResponse<DashboardData>>('/api/dashboard');
    return res.data;
  },
};

export const weeklyReviewApi = {
  async listAll(): Promise<WeeklyReview[]> {
    const res = await apiFetch<ApiResponse<WeeklyReview[]>>('/api/weekly-reviews');
    return res.data;
  },

  async getCurrent(): Promise<WeeklyReview | null> {
    try {
      const res = await apiFetch<ApiResponse<WeeklyReview>>('/api/weekly-reviews/current');
      return res.data;
    } catch (e: any) {
      if (e?.status === 404) return null;
      throw e;
    }
  },

  async getById(id: number): Promise<WeeklyReview> {
    const res = await apiFetch<ApiResponse<WeeklyReview>>(`/api/weekly-reviews/${id}`);
    return res.data;
  },

  async create(payload: WeeklyReviewRequest): Promise<WeeklyReview> {
    const res = await apiFetch<ApiResponse<WeeklyReview>>('/api/weekly-reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: WeeklyReviewRequest): Promise<WeeklyReview> {
    const res = await apiFetch<ApiResponse<WeeklyReview>>(`/api/weekly-reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/weekly-reviews/${id}`, {
      method: 'DELETE',
    });
  },
};

// --- Second Brain APIs ---

import type { Note, NoteRequest, RelationTargetType } from '../types/notes';

export const notesApi = {
  async list(params?: {
    isArchived?: boolean;
    isFavorite?: boolean;
    tag?: string;
    query?: string;
  }): Promise<Note[]> {
    const searchParams = new URLSearchParams();
    if (params?.isArchived !== undefined) searchParams.set('isArchived', String(params.isArchived));
    if (params?.isFavorite !== undefined) searchParams.set('isFavorite', String(params.isFavorite));
    if (params?.tag) searchParams.set('tag', params.tag);
    if (params?.query) searchParams.set('query', params.query);
    const qs = searchParams.toString();
    const res = await apiFetch<ApiResponse<Note[]>>(`/api/notes${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getById(id: number): Promise<Note> {
    const res = await apiFetch<ApiResponse<Note>>(`/api/notes/${id}`);
    return res.data;
  },

  async create(payload: NoteRequest): Promise<Note> {
    const res = await apiFetch<ApiResponse<Note>>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: NoteRequest): Promise<Note> {
    const res = await apiFetch<ApiResponse<Note>>(`/api/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleFavorite(id: number): Promise<Note> {
    const res = await apiFetch<ApiResponse<Note>>(`/api/notes/${id}/favorite`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async toggleArchive(id: number): Promise<Note> {
    const res = await apiFetch<ApiResponse<Note>>(`/api/notes/${id}/archive`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/notes/${id}`, {
      method: 'DELETE',
    });
  },

  async getTags(): Promise<string[]> {
    const res = await apiFetch<ApiResponse<string[]>>('/api/notes/tags');
    return res.data;
  },

  async getRelated(targetType: RelationTargetType, targetId: number): Promise<Note[]> {
    const res = await apiFetch<ApiResponse<Note[]>>(
      `/api/notes/related?targetType=${targetType}&targetId=${targetId}`
    );
    return res.data;
  },

  async downloadMarkdown(id: number, filename?: string): Promise<void> {
    const response = await fetch(`/api/notes/${id}/export`, {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Falha ao exportar nota Markdown');
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `nota_${id}.md`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  async createTask(id: number, payload?: { title?: string; priority?: Priority; dueDate?: string; projectId?: number; goalId?: number }): Promise<Task> {
    const res = await apiFetch<ApiResponse<Task>>(`/api/notes/${id}/create-task`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
    return res.data;
  },
};

// --- DevPilot APIs ---

import type {
  DevProject,
  DevProjectRequest,
  DevProjectStatus,
  DevSession,
  DevSessionRequest,
  Snippet,
  SnippetRequest,
  ErrorSolution,
  ErrorSolutionRequest,
  StudyTrack,
  StudyTrackRequest,
  StudyTrackStatus,
  StudyTrackStepRequest,
} from '../types/devpilot';

export const devProjectsApi = {
  async list(status?: DevProjectStatus, query?: string): Promise<DevProject[]> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (query) params.set('query', query);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await apiFetch<ApiResponse<DevProject[]>>(`/api/dev/projects${queryString}`);
    return res.data;
  },

  async getById(id: number): Promise<DevProject> {
    const res = await apiFetch<ApiResponse<DevProject>>(`/api/dev/projects/${id}`);
    return res.data;
  },

  async create(payload: DevProjectRequest): Promise<DevProject> {
    const res = await apiFetch<ApiResponse<DevProject>>('/api/dev/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: DevProjectRequest): Promise<DevProject> {
    const res = await apiFetch<ApiResponse<DevProject>>(`/api/dev/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/dev/projects/${id}`, {
      method: 'DELETE',
    });
  },
};

export const devSessionsApi = {
  async list(devProjectId?: number, query?: string): Promise<DevSession[]> {
    const params = new URLSearchParams();
    if (devProjectId) params.set('devProjectId', devProjectId.toString());
    if (query) params.set('query', query);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await apiFetch<ApiResponse<DevSession[]>>(`/api/dev/sessions${queryString}`);
    return res.data;
  },

  async getById(id: number): Promise<DevSession> {
    const res = await apiFetch<ApiResponse<DevSession>>(`/api/dev/sessions/${id}`);
    return res.data;
  },

  async create(payload: DevSessionRequest): Promise<DevSession> {
    const res = await apiFetch<ApiResponse<DevSession>>('/api/dev/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: DevSessionRequest): Promise<DevSession> {
    const res = await apiFetch<ApiResponse<DevSession>>(`/api/dev/sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/dev/sessions/${id}`, {
      method: 'DELETE',
    });
  },
};

export const snippetsApi = {
  async list(language?: string, devProjectId?: number, query?: string): Promise<Snippet[]> {
    const params = new URLSearchParams();
    if (language) params.set('language', language);
    if (devProjectId) params.set('devProjectId', devProjectId.toString());
    if (query) params.set('query', query);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await apiFetch<ApiResponse<Snippet[]>>(`/api/dev/snippets${queryString}`);
    return res.data;
  },

  async getById(id: number): Promise<Snippet> {
    const res = await apiFetch<ApiResponse<Snippet>>(`/api/dev/snippets/${id}`);
    return res.data;
  },

  async create(payload: SnippetRequest): Promise<Snippet> {
    const res = await apiFetch<ApiResponse<Snippet>>('/api/dev/snippets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: SnippetRequest): Promise<Snippet> {
    const res = await apiFetch<ApiResponse<Snippet>>(`/api/dev/snippets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/dev/snippets/${id}`, {
      method: 'DELETE',
    });
  },
};

export const errorSolutionsApi = {
  async list(technology?: string, language?: string, isVerified?: boolean, devProjectId?: number, query?: string): Promise<ErrorSolution[]> {
    const params = new URLSearchParams();
    if (technology) params.set('technology', technology);
    if (language) params.set('language', language);
    if (isVerified !== undefined) params.set('isVerified', isVerified.toString());
    if (devProjectId) params.set('devProjectId', devProjectId.toString());
    if (query) params.set('query', query);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await apiFetch<ApiResponse<ErrorSolution[]>>(`/api/dev/errors${queryString}`);
    return res.data;
  },

  async getById(id: number): Promise<ErrorSolution> {
    const res = await apiFetch<ApiResponse<ErrorSolution>>(`/api/dev/errors/${id}`);
    return res.data;
  },

  async create(payload: ErrorSolutionRequest): Promise<ErrorSolution> {
    const res = await apiFetch<ApiResponse<ErrorSolution>>('/api/dev/errors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: ErrorSolutionRequest): Promise<ErrorSolution> {
    const res = await apiFetch<ApiResponse<ErrorSolution>>(`/api/dev/errors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleVerified(id: number): Promise<ErrorSolution> {
    const res = await apiFetch<ApiResponse<ErrorSolution>>(`/api/dev/errors/${id}/verify`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/dev/errors/${id}`, {
      method: 'DELETE',
    });
  },
};

export const studyTracksApi = {
  async list(status?: StudyTrackStatus, category?: string, query?: string): Promise<StudyTrack[]> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    if (query) params.set('query', query);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await apiFetch<ApiResponse<StudyTrack[]>>(`/api/dev/study-tracks${queryString}`);
    return res.data;
  },

  async getById(id: number): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>(`/api/dev/study-tracks/${id}`);
    return res.data;
  },

  async create(payload: StudyTrackRequest): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>('/api/dev/study-tracks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(id: number, payload: StudyTrackRequest): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>(`/api/dev/study-tracks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async addStep(trackId: number, payload: StudyTrackStepRequest): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>(`/api/dev/study-tracks/${trackId}/steps`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateStep(trackId: number, stepId: number, payload: StudyTrackStepRequest): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>(`/api/dev/study-tracks/${trackId}/steps/${stepId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async toggleStep(trackId: number, stepId: number): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>(`/api/dev/study-tracks/${trackId}/steps/${stepId}/toggle`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async deleteStep(trackId: number, stepId: number): Promise<StudyTrack> {
    const res = await apiFetch<ApiResponse<StudyTrack>>(`/api/dev/study-tracks/${trackId}/steps/${stepId}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  async delete(id: number): Promise<void> {
    await apiFetch<ApiResponse<void>>(`/api/dev/study-tracks/${id}`, {
      method: 'DELETE',
    });
  },
};

// --- Search APIs ---

import type { GlobalSearchResponse } from '../types/search';

export const searchApi = {
  async global(query: string): Promise<GlobalSearchResponse> {
    const res = await apiFetch<ApiResponse<GlobalSearchResponse>>(
      `/api/search?q=${encodeURIComponent(query)}`
    );
    return res.data;
  },
};




