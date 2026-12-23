import { useRef, useState, type KeyboardEvent } from 'react';
import { Bell, DatabaseBackup, KeyRound, RefreshCw, SlidersHorizontal, UserRound, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDesktopActions } from '../../lib/desktop';
import { Avatar } from '../../components/ui/Avatar';
import { ProfileSettings } from './ProfileSettings';
import { SecuritySettings } from './SecuritySettings';
import { PreferenceSettings } from './PreferenceSettings';
import { NotificationSettings } from './NotificationSettings';
import { AccountsSettings } from './AccountsSettings';
import { DataSettings } from './DataSettings';
import { UpdateSettings } from './UpdateSettings';
import './settings.css';

export type SettingsTab = 'profile' | 'security' | 'preferences' | 'notifications' | 'accounts' | 'data' | 'updates';

const tabs = [
  { id: 'profile', label: 'Perfil', icon: UserRound },
  { id: 'security', label: 'Senha e segurança', icon: KeyRound },
  { id: 'preferences', label: 'Preferências', icon: SlidersHorizontal },
  { id: 'notifications', label: 'Notificações', icon: Bell },
  { id: 'accounts', label: 'Contas', icon: Users },
  { id: 'data', label: 'Dados e backup', icon: DatabaseBackup },
  { id: 'updates', label: 'Atualizações', icon: RefreshCw },
] as const;

/** Configurações da conta, dentro do perfil: uma aba por assunto. */
export function SettingsView({ initialTab = 'profile' }: { initialTab?: SettingsTab }) {
  const { user } = useAuth();
  const desktop = useDesktopActions();
  const visible = tabs.filter(tab => tab.id === 'updates' ? window.nexoDesktop?.updates : tab.id !== 'data' || desktop);
  const [active, setActive] = useState<SettingsTab>(visible.some(tab => tab.id === initialTab) ? initialTab : 'profile');
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  if (!user) return null;

  // Setas movem entre as abas, como pede o padrão de abas.
  const move = (event: KeyboardEvent, index: number) => {
    const delta = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    const edge = { Home: 0, End: visible.length - 1 }[event.key];
    if (delta === undefined && edge === undefined) return;
    event.preventDefault();
    const next = edge ?? (index + delta! + visible.length) % visible.length;
    setActive(visible[next].id);
    buttons.current[next]?.focus();
  };

  return (
    <div className="settings">
      <aside className="settings-nav">
        <div className="settings-identity">
          <Avatar name={user.displayName} src={user.avatar} seed={user.id} size={44} />
          <div>
            <strong>{user.displayName}</strong>
            <span>{user.email ?? user.username}</span>
          </div>
        </div>
        <div role="tablist" aria-label="Configurações" aria-orientation="vertical" className="settings-tabs">
          {visible.map(({ id, label, icon: Icon }, index) => (
            <button key={id} ref={element => { buttons.current[index] = element; }} type="button" role="tab"
              id={`settings-tab-${id}`} aria-controls={`settings-panel-${id}`} aria-selected={active === id}
              tabIndex={active === id ? 0 : -1} className="settings-tab"
              onClick={() => setActive(id)} onKeyDown={event => move(event, index)}>
              <Icon size={17} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </aside>
      <section role="tabpanel" id={`settings-panel-${active}`} aria-labelledby={`settings-tab-${active}`} className="settings-panel" key={active}>
        {active === 'profile' && <ProfileSettings />}
        {active === 'security' && <SecuritySettings />}
        {active === 'preferences' && <PreferenceSettings />}
        {active === 'notifications' && <NotificationSettings />}
        {active === 'accounts' && <AccountsSettings />}
        {active === 'data' && desktop && <DataSettings />}
        {active === 'updates' && <UpdateSettings />}
      </section>
    </div>
  );
}
