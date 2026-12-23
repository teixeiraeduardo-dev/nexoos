import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { Switch } from '../../components/liquid-glass/controls/Switch';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { brand } from '../../components/ui/Logo';
import { useAccountPreferences } from '../../lib/useAccountPreferences';
import type { AccountPreferences } from '../../lib/accountPreferences';
import { FormError, Section, errorMessage } from './Section';

type Notifications = AccountPreferences['notifications'];

export function NotificationSettings() {
  const [preferences, update] = useAccountPreferences();
  const [error, setError] = useState<string>();
  const [permission, setPermission] = useState(() => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission));
  const notifications = preferences.notifications;
  const save = (change: Partial<Notifications>) => {
    setError(undefined);
    update({ notifications: { ...notifications, ...change } }).catch(failure => setError(errorMessage(failure, 'Não foi possível salvar.')));
  };
  const ask = async () => setPermission(await Notification.requestPermission());

  return (
    <>
      <Section title="Notificações do sistema" description="Aparecem no canto da tela do Windows enquanto o NexoOS está aberto.">
        {permission === 'granted' && <p className="settings-note">Permitidas neste computador.</p>}
        {permission === 'default' && (
          <Button type="button" variant="secondary" onClick={() => void ask()}><BellRing size={16} aria-hidden="true" /> Permitir notificações</Button>
        )}
        {permission === 'denied' && <p className="settings-note">Bloqueadas. Libere nas configurações de notificação do Windows para receber os lembretes.</p>}
        {permission === 'unsupported' && <p className="settings-note">Este ambiente não mostra notificações do sistema.</p>}
        <Switch size="sm" color={brand.life} label="Resumo do dia ao entrar (tarefas de hoje e atrasadas)" checked={notifications.dailySummary}
          onChange={on => save({ dailySummary: on })} />
        <Switch size="sm" color={brand.life} label="Lembrete da revisão semanal aos domingos" checked={notifications.weeklyReview}
          onChange={on => save({ weeklyReview: on })} />
        <div className="settings-reminder">
          <Switch size="sm" color={brand.life} label="Lembrete de hábitos diários ainda não marcados" checked={notifications.habitReminder}
            onChange={on => save({ habitReminder: on })} />
          <Input label="Horário" type="time" value={notifications.habitTime} disabled={!notifications.habitReminder}
            onChange={event => { if (event.target.value) save({ habitTime: event.target.value }); }} />
        </div>
      </Section>
      <Section title="Avisos na tela" description="Mensagens curtas ao salvar, concluir ou excluir. Erros sempre aparecem.">
        <Switch size="sm" color={brand.life} label="Mostrar avisos de confirmação" checked={notifications.toasts}
          onChange={on => save({ toasts: on })} />
      </Section>
      <FormError message={error} />
    </>
  );
}
