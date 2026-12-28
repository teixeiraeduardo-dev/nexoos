import { DatabaseBackup, FolderOpen, Upload } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useDesktopActions } from '../../lib/desktop';
import { useUpdates } from '../../lib/updates';
import { Section } from './Section';

export function DataSettings() {
  const desktop = useDesktopActions();
  const { state } = useUpdates();
  if (!desktop) return null;
  return (
    <>
      <Section title="Backup" description="O arquivo guarda todas as contas deste computador, com tudo o que cada uma tem.">
        <div className="settings-actions">
          <Button type="button" variant="secondary" onClick={desktop.exportBackup}><DatabaseBackup size={16} aria-hidden="true" /> Exportar backup</Button>
          <Button type="button" variant="ghost" onClick={desktop.restoreBackup}><Upload size={16} aria-hidden="true" /> Restaurar backup</Button>
        </div>
        <p className="settings-note">Restaurar substitui as contas e os dados atuais pelos do arquivo.</p>
        {state?.store && <p className="settings-note" data-tone="danger">Desinstalar o NexoOS apaga todas as contas e os dados. Exporte um backup antes.</p>}
      </Section>
      <Section title="Pasta de dados" description="Banco, registros e os arquivos de configuração do Google (google-oauth.json) e do e-mail (email.json).">
        <Button type="button" variant="ghost" onClick={desktop.openDataFolder}><FolderOpen size={16} aria-hidden="true" /> Abrir pasta de dados</Button>
      </Section>
    </>
  );
}
