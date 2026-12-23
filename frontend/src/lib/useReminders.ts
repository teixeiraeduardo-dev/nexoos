import { useEffect } from 'react';
import type { User } from '../types/auth';
import { readAccountPreferences } from './accountPreferences';
import { dashboardApi, habitsApi, weeklyReviewApi } from './api';
import { localDate } from './date';
import { readPreference, savePreference } from './preferences';

/** Notificações do sistema permitidas? Sem suporte, nunca. */
export function notificationsAllowed() {
  return typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

function notify(title: string, body: string, tag: string) {
  if (!notificationsAllowed()) return;
  try {
    new Notification(title, { body, tag, icon: '/nexoos.svg' });
  } catch {
    // Alguns ambientes só aceitam notificações vindas de um service worker.
  }
}

/** Cada aviso sai no máximo uma vez por dia e por conta. */
function once(user: User, kind: string, run: () => Promise<void>) {
  const key = `nexoos:notified:${user.id}:${kind}`;
  const today = localDate();
  if (readPreference(key) === today) return;
  savePreference(key, today);
  void run().catch(() => undefined);
}

/**
 * Lembretes da conta conectada, conforme as preferências de notificação:
 * resumo do dia ao entrar, hábitos pendentes no horário escolhido e revisão semanal aos domingos.
 */
export function useReminders(user: User | null) {
  const preferences = user ? readAccountPreferences(user).notifications : null;
  const key = JSON.stringify(preferences);

  useEffect(() => {
    if (!user || !preferences) return;

    if (preferences.dailySummary) {
      once(user, 'daily', async () => {
        const data = await dashboardApi.getDashboard();
        const today = localDate();
        const dueToday = data.upcomingTasks.filter(task => task.dueDate === today).length;
        if (!dueToday && !data.overdueTasks) return;
        const parts = [
          dueToday && `${dueToday} ${dueToday === 1 ? 'tarefa vence' : 'tarefas vencem'} hoje`,
          data.overdueTasks && `${data.overdueTasks} ${data.overdueTasks === 1 ? 'está atrasada' : 'estão atrasadas'}`,
        ].filter(Boolean);
        notify('Seu dia no NexoOS', `${parts.join(' e ')}.`, 'nexoos-daily');
      });
    }

    if (preferences.weeklyReview && new Date().getDay() === 0) {
      once(user, 'weekly', async () => {
        if (await weeklyReviewApi.getCurrent()) return;
        notify('Revisão da semana', 'Reserve alguns minutos para revisar a semana e planejar a próxima.', 'nexoos-weekly');
      });
    }

    if (!preferences.habitReminder) return;
    const check = () => {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (time < preferences.habitTime) return;
      once(user, 'habits', async () => {
        const today = localDate();
        const habits = (await habitsApi.listActive()).filter(habit => habit.frequency === 'DAILY');
        const logs = await Promise.all(habits.map(habit => habitsApi.getLogs(habit.id, today, today)));
        const pending = habits.filter((_, index) => !logs[index].some(log => log.completed));
        if (!pending.length) return;
        const names = pending.slice(0, 3).map(habit => habit.name).join(', ');
        notify('Hábitos de hoje', `Ainda faltam: ${names}${pending.length > 3 ? ` e mais ${pending.length - 3}` : ''}.`, 'nexoos-habits');
      });
    };
    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
    // As preferências entram pela chave serializada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, key]);
}
