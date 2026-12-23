import { LogOut, Settings, Users } from 'lucide-react';
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuSeparator, GlassMenuTrigger } from '../liquid-glass/glass-menu';
import { Avatar } from '../ui/Avatar';
import type { User } from '../../types/auth';

interface AccountMenuProps {
  user: User;
  onOpenChange: (open: boolean) => void;
  onSettings: () => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
}

/** Perfil no pé da barra lateral: configurações, troca de conta e saída. */
export function AccountMenu({ user, onOpenChange, onSettings, onSwitchAccount, onLogout }: AccountMenuProps) {
  return (
    <GlassMenu onOpenChange={onOpenChange}>
      <GlassMenuTrigger data-glass-fill="" className="deck-account-trigger" aria-label={`Conta de ${user.displayName}`}>
        <Avatar name={user.displayName} src={user.avatar} seed={user.id} size={30} className="deck-initials" />
        <span className="deck-account-name">{user.displayName}</span>
      </GlassMenuTrigger>
      <GlassMenuContent side="top" align="start">
        <GlassMenuItem onSelect={onSettings}><Settings size={16} aria-hidden="true" /> Configurações</GlassMenuItem>
        <GlassMenuItem onSelect={onSwitchAccount}><Users size={16} aria-hidden="true" /> Trocar de conta</GlassMenuItem>
        <GlassMenuSeparator />
        <GlassMenuItem onSelect={onLogout}><LogOut size={16} aria-hidden="true" /> Encerrar sessão</GlassMenuItem>
      </GlassMenuContent>
    </GlassMenu>
  );
}
