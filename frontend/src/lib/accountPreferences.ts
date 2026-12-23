import type { User } from '../types/auth';
import { applyAppearance, type Appearance } from './appearance';
import { savePreference } from './preferences';

/** Preferências de cada conta, guardadas no servidor (JSON em app_users.preferences). */
export interface AccountPreferences {
  /** Tela aberta logo depois de entrar. */
  startTab: string;
  /** Barra lateral ao entrar: a última escolha, sempre aberta ou sempre recolhida. */
  sidebar: 'remember' | 'open' | 'closed';
  /** Fundo animado dos módulos. */
  background: Appearance;
  notifications: {
    /** Notificação do sistema ao entrar, com as tarefas de hoje e as atrasadas. */
    dailySummary: boolean;
    /** Lembrete dos hábitos ainda não marcados, no horário escolhido, com o app aberto. */
    habitReminder: boolean;
    habitTime: string;
    /** Aviso para fazer a revisão da semana, aos domingos. */
    weeklyReview: boolean;
    /** Avisos na tela ao salvar, excluir e concluir. */
    toasts: boolean;
  };
}

export const defaultPreferences: AccountPreferences = {
  startTab: 'dashboard',
  sidebar: 'remember',
  background: { intensity: 60, motion: true },
  notifications: { dailySummary: true, habitReminder: false, habitTime: '20:00', weeklyReview: true, toasts: true },
};

export function readAccountPreferences(user: Pick<User, 'preferences'> | null): AccountPreferences {
  let saved: Partial<AccountPreferences> = {};
  try {
    saved = user?.preferences ? JSON.parse(user.preferences) : {};
  } catch {
    saved = {};
  }
  return {
    ...defaultPreferences,
    ...saved,
    background: { ...defaultPreferences.background, ...saved.background },
    notifications: { ...defaultPreferences.notifications, ...saved.notifications },
  };
}

/** Aplica o que vale para a tela inteira assim que a conta entra. */
export function applyAccountPreferences(user: User) {
  const preferences = readAccountPreferences(user);
  applyAppearance(preferences.background);
  if (preferences.sidebar !== 'remember') savePreference('nexoos:sidebar', preferences.sidebar);
  document.documentElement.dataset.toasts = preferences.notifications.toasts ? 'on' : 'off';
}
