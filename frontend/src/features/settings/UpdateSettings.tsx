import { RefreshCw, RotateCw } from 'lucide-react';
import { Switch } from '../../components/liquid-glass/controls/Switch';
import { Button } from '../../components/ui/Button';
import { brand } from '../../components/ui/Logo';
import { releasesUrl, useUpdates, type UpdateState } from '../../lib/updates';
import { Section } from './Section';

function describe({ phase, next, message }: UpdateState) {
  if (message) return message;
  switch (phase) {
    case 'checking': return 'Procurando atualizações…';
    case 'current': return 'Você já usa a versão mais recente.';
    case 'downloading': return `Baixando a versão ${next}. Você pode continuar usando o NexoOS.`;
    case 'ready': return `A versão ${next} está pronta para instalar.`;
    case 'installing': return 'Salvando um backup antes de atualizar…';
    default: return undefined;
  }
}

export function UpdateSettings() {
  const { bridge, state, install } = useUpdates();
  if (!bridge || !state) return null;
  const busy = ['checking', 'downloading', 'installing'].includes(state.phase);
  return (
    <>
      <Section title="Versão do aplicativo" description={<>Você usa a versão <strong>{state.version}</strong>.</>}>
        {state.supported ? (
          <div className="settings-actions">
            {state.phase === 'ready' || state.phase === 'installing'
              ? <Button type="button" disabled={busy} onClick={() => void install()}><RotateCw size={16} aria-hidden="true" /> Reiniciar e atualizar</Button>
              : <Button type="button" variant="secondary" disabled={busy} onClick={() => void bridge.check()}><RefreshCw size={16} aria-hidden="true" /> Procurar atualizações</Button>}
            <a className="settings-link" href={releasesUrl} target="_blank" rel="noreferrer">Ver novidades</a>
          </div>
        ) : <p className="settings-note">{state.store ? 'A Microsoft Store atualiza o NexoOS.' : 'Esta execução não recebe atualizações.'}</p>}
        <p className="settings-note" role="status" data-tone={state.message ? 'danger' : undefined}>{describe(state)}</p>
        {/* Fora da região anunciada: o leitor de tela não repete cada ponto percentual. */}
        {state.phase === 'downloading' && <progress className="settings-progress" aria-label="Download da atualização" max={100} value={state.percent ?? 0} />}
        {state.supported && <p className="settings-note">Antes de atualizar, o NexoOS salva um backup na pasta de dados e guarda os três últimos.</p>}
      </Section>
      {state.supported && (
        <Section title="Verificação automática" description="Ao abrir, o NexoOS pergunta ao GitHub se há versão nova e, se houver, baixa em segundo plano. Nada é instalado sem você confirmar.">
          <Switch size="sm" color={brand.life} label="Procurar atualizações ao abrir" checked={state.automatic} onChange={on => void bridge.setAutomatic(on)} />
          <p className="settings-note">Nenhum dado das suas contas é enviado. Como em qualquer site, o GitHub recebe o endereço de internet deste computador. Com a opção desligada, o NexoOS só consulta quando você clicar em Procurar atualizações.</p>
        </Section>
      )}
    </>
  );
}
