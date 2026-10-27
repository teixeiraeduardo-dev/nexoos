import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { NavigationTab } from '../../components/layout/Shell';
import { Construction } from 'lucide-react';

interface ModulePlaceholderProps {
  tab: NavigationTab;
}

const moduleInfoMap: Record<NavigationTab, { title: string; phase: string; description: string }> = {
  dashboard: { title: 'Dashboard', phase: 'Fase 2', description: 'Visão geral calculada com tarefas, hábitos, prazos e progresso de projetos.' },
  tasks: { title: 'Tarefas', phase: 'Fase 2', description: 'Criação, priorização, prazos, filtros e agrupamento por projetos e objetivos.' },
  projects: { title: 'Projetos', phase: 'Fase 2', description: 'Administração de projetos com cálculo de progresso e tarefas associadas.' },
  goals: { title: 'Objetivos', phase: 'Fase 2', description: 'Metas de curto, médio e longo prazo com marcos e vinculação de tarefas.' },
  habits: { title: 'Hábitos', phase: 'Fase 2', description: 'Rastreamento de consistência diária e sequências sem duplicações.' },
  weekly_review: { title: 'Revisão Semanal', phase: 'Fase 2', description: 'Balanço da semana, aprendizados e planejamento de prioridades.' },
  notes: { title: 'Notas & Conhecimento', phase: 'Fase 3', description: 'Editor Markdown sanitizado, tags, favoritos e pesquisa real.' },
  dev_projects: { title: 'Projetos de Código', phase: 'Fase 4', description: 'Registro de repositórios, tecnologias, caminhos locais e status.' },
  dev_diary: { title: 'Diário de Bordo Dev', phase: 'Fase 4', description: 'Registro cronológico e pesquisável de sessões de estudo e programação.' },
  snippets: { title: 'Biblioteca de Snippets', phase: 'Fase 4', description: 'Armazenamento de trechos de código com destaque e cópia rápida.' },
  error_solutions: { title: 'Erros & Soluções', phase: 'Fase 4', description: 'Base de conhecimento de bugs, causas raízes e soluções validadas.' },
  study_tracks: { title: 'Trilhas de Estudo', phase: 'Fase 4', description: 'Trilhas com etapas ordenadas, progresso real e materiais vinculados.' },
};

export const ModulePlaceholder: React.FC<ModulePlaceholderProps> = ({ tab }) => {
  const info = moduleInfoMap[tab] || {
    title: 'Módulo',
    phase: 'Planejado',
    description: 'Funcionalidade em fase de planejamento.',
  };

  return (
    <div style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 'var(--space-4)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700 }}>{info.title}</h2>
          <Badge variant="accent">{info.phase}</Badge>
        </div>
        <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-muted)' }}>{info.description}</p>
      </div>

      <Card variant="surface" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'var(--raised)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent)',
            marginBottom: '16px',
          }}
        >
          <Construction size={24} />
        </div>
        <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, marginBottom: '8px' }}>
          Módulo Programado para {info.phase}
        </h3>
        <p style={{ maxWidth: '480px', margin: '0 auto', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
          A infraestrutura técnica, autenticação e persistência PostgreSQL já estão ativas. A implementação deste domínio
          ocorrerá na sequência incremental do projeto.
        </p>
      </Card>
    </div>
  );
};
