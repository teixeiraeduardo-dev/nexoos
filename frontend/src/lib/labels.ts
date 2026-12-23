import type { Priority } from '../types/lifeos';

/** Rótulos em português dos estados gravados pela API. */
const labels: Record<string, string> = {
  PENDING: 'Pendente', IN_PROGRESS: 'Em andamento', COMPLETED: 'Concluído', CANCELLED: 'Cancelado',
  PLANNING: 'Planejamento', ACTIVE: 'Ativo', ON_HOLD: 'Em espera', ARCHIVED: 'Arquivado',
  NOT_STARTED: 'Não iniciado', ACHIEVED: 'Alcançado', PAUSED: 'Pausado',
};
const priorities: Record<Priority, string> = { LOW: 'Baixa', MEDIUM: 'Média', HIGH: 'Alta', URGENT: 'Urgente' };

export const statusLabel = (status: string) => labels[status] ?? status;
export const priorityLabel = (priority: Priority) => priorities[priority] ?? priority;
