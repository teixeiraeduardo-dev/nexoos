import type { ReactNode } from 'react';
import { GlassButton } from '../liquid-glass/glass-button';

/** Ação principal de uma tela, no topo direito. Uma por tela. */
export function PageAction({ icon, onClick, children }: { icon: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <GlassButton type="button" size="md" material="tinted" className="nexoos-page-action" icon={icon} onClick={onClick}>
      {children}
    </GlassButton>
  );
}
