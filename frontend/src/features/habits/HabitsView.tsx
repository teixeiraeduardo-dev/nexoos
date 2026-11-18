import { useOpenRecord } from '../../lib/useOpenRecord';
import { localDate } from '../../lib/date';
import React, { useEffect, useState } from 'react';
import {
  Flame,
  Plus,
  Archive,
  Trash2,
  Edit2,
  AlertCircle,
  Check,
} from 'lucide-react';
import { habitsApi } from '../../lib/api';
import { Habit, HabitRequest, HabitFrequency } from '../../types/lifeos';
import { SolidCard } from '../../components/glass/SolidCard';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const HabitsView: React.FC<{ selectedId?: number }> = ({ selectedId }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<Record<number, Record<string, boolean>>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [formData, setFormData] = useState<HabitRequest>({
    name: '',
    description: '',
    frequency: 'DAILY',
    targetDaysPerWeek: 7,
    color: '#bbf43c',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Generate last 7 days list
  const getLast7Days = () => {
    const days: Array<{ date: string; dayName: string; dayNumber: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = localDate(d);
      const dayName = d.toLocaleDateString('pt-BR', { weekday: 'short' });
      days.push({
        date: dateStr,
        dayName: dayName.replace('.', '').toUpperCase(),
        dayNumber: d.getDate(),
      });
    }
    return days;
  };

  const last7Days = getLast7Days();
  const startDateStr = last7Days[0].date;
  const endDateStr = last7Days[last7Days.length - 1].date;

  const fetchHabitsAndLogs = async () => {
    try {
      setIsLoading(true);
      const loadedHabits = showArchived
        ? await habitsApi.listAll()
        : await habitsApi.listActive();
      setHabits(loadedHabits);

      // Load logs for all habits for the 7-day range
      const logsMap: Record<number, Record<string, boolean>> = {};
      await Promise.all(
        loadedHabits.map(async (h) => {
          try {
            const logs = await habitsApi.getLogs(h.id, startDateStr, endDateStr);
            logsMap[h.id] = {};
            logs.forEach((log) => {
              if (log.completed) {
                logsMap[h.id][log.logDate] = true;
              }
            });
          } catch (e) {
            logsMap[h.id] = {};
          }
        })
      );
      setHabitLogs(logsMap);
    } catch (err: any) {
      console.error('Falha ao carregar hábitos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHabitsAndLogs();
  }, [showArchived]);

  const handleOpenCreateModal = () => {
    setEditingHabit(null);
    setFormData({
      name: '',
      description: '',
      frequency: 'DAILY',
      targetDaysPerWeek: 7,
      color: '#bbf43c',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setFormData({
      name: habit.name,
      description: habit.description || '',
      frequency: habit.frequency,
      targetDaysPerWeek: habit.targetDaysPerWeek,
      color: habit.color || '#bbf43c',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('O nome do hábito é obrigatório.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      if (editingHabit) {
        await habitsApi.update(editingHabit.id, formData);
      } else {
        await habitsApi.create(formData);
      }
      setIsModalOpen(false);
      fetchHabitsAndLogs();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar hábito.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDay = async (habitId: number, dateStr: string) => {
    try {
      // Optimistic update
      const current = !!habitLogs[habitId]?.[dateStr];
      setHabitLogs((prev) => ({
        ...prev,
        [habitId]: {
          ...prev[habitId],
          [dateStr]: !current,
        },
      }));

      await habitsApi.toggleDay(habitId, dateStr);
      // Re-fetch to update streaks accurately
      const updated = await habitsApi.getById(habitId);
      setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)));
    } catch (err: any) {
      console.error('Falha ao alternar dia:', err);
      fetchHabitsAndLogs();
    }
  };

  const handleToggleArchive = async (id: number) => {
    try {
      await habitsApi.toggleArchive(id);
      fetchHabitsAndLogs();
    } catch (err: any) {
      console.error('Falha ao alternar arquivamento:', err);
    }
  };

  const handleDeleteHabit = async (id: number) => {
    if (window.confirm('Tem certeza que deseja excluir este hábito permanentemente? Todo o histórico será apagado.')) {
      try {
        await habitsApi.delete(id);
        fetchHabitsAndLogs();
      } catch (err: any) {
        console.error('Falha ao excluir hábito:', err);
      }
    }
  };

  useOpenRecord(selectedId, isLoading, habitsApi.getById, handleOpenEditModal);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text)' }}>
            Rastreador de Hábitos & Rotinas
          </h2>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Consistência diária, histórico com sequências (streaks) e taxa de sucesso semanal.
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            variant="secondary"
            onClick={() => setShowArchived(!showArchived)}
          >
            <Archive size={14} style={{ marginRight: '6px' }} />
            {showArchived ? 'Ocultar Arquivados' : 'Ver Arquivados'}
          </Button>
          <Button variant="primary" onClick={handleOpenCreateModal}>
            <Plus size={16} style={{ marginRight: '6px' }} /> Novo Hábito
          </Button>
        </div>
      </div>

      {/* Grid de Hábitos com Tabela Semanal */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          Carregando hábitos e histórico semanal...
        </div>
      ) : habits.length === 0 ? (
        <SolidCard style={{ textAlign: 'center', padding: '50px 20px' }}>
          <Flame size={36} color="var(--accent)" style={{ marginBottom: '12px' }} />
          <h3 style={{ margin: '0 0 6px 0', color: 'var(--text)' }}>Nenhum hábito cadastrado</h3>
          <p style={{ margin: '0 0 16px 0', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
            Crie hábitos como leitura diária, exercícios ou commits consistentes para monitorar sua rotina.
          </p>
          <Button variant="primary" size="sm" onClick={handleOpenCreateModal}>
            <Plus size={14} style={{ marginRight: '6px' }} /> Criar Hábito
          </Button>
        </SolidCard>
      ) : (
        <SolidCard variant="raised" style={{ padding: '0', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface)' }}>
                <th style={{ padding: '14px 20px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Hábito / Frequência
                </th>
                <th style={{ padding: '14px 12px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'center' }}>
                  Sequência
                </th>
                <th style={{ padding: '14px 12px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'center' }}>
                  Recorde
                </th>
                {/* 7 Colunas dos últimos 7 dias */}
                {last7Days.map((d, index) => {
                  const isToday = index === 6;
                  return (
                    <th
                      key={d.date}
                      style={{
                        padding: '10px 8px',
                        fontSize: '11px',
                        color: isToday ? 'var(--accent)' : 'var(--text-muted)',
                        fontWeight: isToday ? 700 : 500,
                        textAlign: 'center',
                        backgroundColor: isToday ? 'var(--raised)' : 'transparent',
                        minWidth: '44px',
                      }}
                    >
                      <span style={{ display: 'block', fontSize: '10px' }}>{d.dayName}</span>
                      <span style={{ fontSize: '13px' }}>{d.dayNumber}</span>
                    </th>
                  );
                })}
                <th style={{ padding: '14px 16px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'right' }}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit) => {
                const logs = habitLogs[habit.id] || {};
                return (
                  <tr
                    key={habit.id}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      opacity: habit.archived ? 0.6 : 1,
                    }}
                  >
                    {/* Nome do Hábito */}
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            backgroundColor: habit.color || 'var(--accent)',
                          }}
                        />
                        <div>
                          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)', display: 'block' }}>
                            {habit.name}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-faint)' }}>
                            Meta: {habit.targetDaysPerWeek}x / sem {habit.archived ? '(Arquivado)' : ''}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Sequência Atual */}
                    <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                      <span
                        style={{
                          fontSize: 'var(--fs-sm)',
                          fontWeight: 700,
                          color: habit.currentStreak > 0 ? 'var(--accent)' : 'var(--text-muted)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                        }}
                      >
                        <Flame size={14} /> {habit.currentStreak}d
                      </span>
                    </td>

                    {/* Recorde */}
                    <td style={{ padding: '14px 12px', textAlign: 'center', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                      {habit.longestStreak}d
                    </td>

                    {/* 7 Checkboxes Interativos */}
                    {last7Days.map((d, index) => {
                      const isChecked = !!logs[d.date];
                      const isToday = index === 6;
                      return (
                        <td
                          key={d.date}
                          style={{
                            padding: '8px',
                            textAlign: 'center',
                            backgroundColor: isToday ? 'var(--nested)' : 'transparent',
                          }}
                        >
                          <button
                            disabled={habit.archived}
                            onClick={() => handleToggleDay(habit.id, d.date)}
                            title={`Marcar/Desmarcar em ${d.date}`}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: isChecked ? 'var(--accent)' : 'var(--nested)',
                              border: isChecked ? '1px solid var(--accent)' : '1px solid var(--border)',
                              color: isChecked ? 'var(--accent-ink)' : 'transparent',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all var(--transition-fast)',
                            }}
                          >
                            {isChecked && <Check size={16} strokeWidth={3} />}
                          </button>
                        </td>
                      );
                    })}

                    {/* Ações */}
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '4px' }}>
                        <button
                          onClick={() => handleOpenEditModal(habit)}
                          title="Editar Hábito"
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleToggleArchive(habit.id)}
                          title={habit.archived ? 'Desarquivar Hábito' : 'Arquivar Hábito'}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                        >
                          <Archive size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(habit.id)}
                          title="Excluir Permanentemente"
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--negative)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </SolidCard>
      )}

      {/* Modal Criar/Editar Hábito */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingHabit ? 'Editar Hábito' : 'Novo Hábito'}
        description="Defina hábitos claros com frequência semanal."
      >
        <form onSubmit={handleSaveHabit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {formError && (
            <div
              style={{
                padding: '10px 14px',
                backgroundColor: 'var(--negative-dim)',
                color: 'var(--negative)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--fs-xs)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={16} /> {formError}
            </div>
          )}

          <Input
            label="Nome do Hábito *"
            placeholder="Ex: Ler documentação técnica"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Descrição / Gatilho
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Após o café da manhã, ler 2 artigos de engenharia..."
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              style={{
                backgroundColor: 'var(--raised)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '10px 12px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Frequência
              </label>
              <select
                value={formData.frequency}
                onChange={(e) => setFormData({ ...formData, frequency: e.target.value as HabitFrequency, targetDaysPerWeek: e.target.value === 'DAILY' ? 7 : e.target.value === 'WEEKLY' ? 1 : formData.targetDaysPerWeek })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                <option value="DAILY">Diária</option>
                <option value="WEEKLY">Semanal</option>
                <option value="CUSTOM">Personalizada</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                Meta Semanal (dias/semana)
              </label>
              <select
                disabled={formData.frequency !== 'CUSTOM'}
                value={formData.targetDaysPerWeek}
                onChange={(e) => setFormData({ ...formData, targetDaysPerWeek: Number(e.target.value) })}
                style={{
                  backgroundColor: 'var(--raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text)',
                  padding: '8px 12px',
                  fontSize: 'var(--fs-sm)',
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <option key={num} value={num}>
                    {num} dia{num > 1 ? 's' : ''} por semana
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : editingHabit ? 'Atualizar Hábito' : 'Criar Hábito'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
