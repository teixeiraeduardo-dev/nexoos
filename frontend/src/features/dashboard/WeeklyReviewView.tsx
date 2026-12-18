import { GlassPanel } from '../../components/glass/GlassPanel';
import { formatDay, localDate } from '../../lib/date';
import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  History,
} from 'lucide-react';
import { weeklyReviewApi } from '../../lib/api';
import { WeeklyReview, WeeklyReviewRequest } from '../../types/lifeos';
import { SolidCard } from '../../components/glass/SolidCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const WeeklyReviewView: React.FC = () => {
  const [currentReview, setCurrentReview] = useState<WeeklyReview | null>(null);
  const [pastReviews, setPastReviews] = useState<WeeklyReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form state
  const [weekStart, setWeekStart] = useState('');
  const [weekEnd, setWeekEnd] = useState('');
  const [summary, setSummary] = useState('');
  const [learnings, setLearnings] = useState('');
  const [difficulties, setDifficulties] = useState('');
  const [prioritiesNextWeek, setPrioritiesNextWeek] = useState('');

  // Calculate current week Monday to Sunday
  const getWeekDates = () => {
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diffToMonday));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return {
      start: localDate(monday),
      end: localDate(sunday),
    };
  };

  const fetchReviews = async () => {
    try {
      setIsLoading(true);
      const [curr, all] = await Promise.all([
        weeklyReviewApi.getCurrent(),
        weeklyReviewApi.listAll(),
      ]);

      const { start, end } = getWeekDates();
      setWeekStart(start);
      setWeekEnd(end);

      if (curr) {
        setCurrentReview(curr);
        setSummary(curr.summary || '');
        setLearnings(curr.learnings || '');
        setDifficulties(curr.difficulties || '');
        setPrioritiesNextWeek(curr.prioritiesNextWeek || '');
      }

      setPastReviews(all.filter((r) => r.weekStartDate !== start));
    } catch (err: any) {
      console.error('Falha ao carregar revisões semanais:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) {
      setErrorMessage('O resumo da semana é obrigatório para registrar a revisão.');
      return;
    }

    try {
      setIsSaving(true);
      setErrorMessage(null);
      setSaveSuccess(false);

      const payload: WeeklyReviewRequest = {
        weekStartDate: weekStart,
        weekEndDate: weekEnd,
        summary: summary.trim(),
        learnings: learnings.trim() || undefined,
        difficulties: difficulties.trim() || undefined,
        prioritiesNextWeek: prioritiesNextWeek.trim() || undefined,
      };

      if (currentReview) {
        const updated = await weeklyReviewApi.update(currentReview.id, payload);
        setCurrentReview(updated);
      } else {
        const created = await weeklyReviewApi.create(payload);
        setCurrentReview(created);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
      fetchReviews();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha ao salvar a revisão semanal.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
        Carregando formulário de revisão semanal...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text)' }}>
            Revisão Semanal
          </h2>
          <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            Momento dedicado para reflexão, consolidação de aprendizados e planejamento das prioridades da próxima semana.
          </span>
        </div>

        <Badge variant="accent" style={{ fontSize: 'var(--fs-xs)', padding: '6px 12px' }}>
          Semana de {formatDay(weekStart)} a {formatDay(weekEnd)}
        </Badge>
      </div>

      {saveSuccess && (
        <GlassPanel className="glass-toast" role="status"
          style={{
            padding: '12px 16px',
            color: 'var(--positive)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--fs-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <CheckCircle2 size={18} /> Revisão semanal salva com sucesso!
        </GlassPanel>
      )}

      {errorMessage && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--negative-dim)',
            color: 'var(--negative)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--fs-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <AlertCircle size={18} /> {errorMessage}
        </div>
      )}

      {/* Editor da Revisão da Semana */}
      <SolidCard variant="raised" style={{ padding: 'var(--space-6)' }}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* 1. Resumo */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CalendarDays size={16} color="var(--accent)" />
              1. Resumo da Semana *
            </label>
            <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              Como você resume a produtividade e o ritmo geral desta semana?
            </p>
            <textarea
              rows={3}
              placeholder="Ex: Entregas alinhadas com o planejamento, boa cadência de commits e foco no LifeOS..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '12px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
          </div>

          {/* 2. Aprendizados */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={16} color="var(--warning)" />
              2. Aprendizados & Conquistas
            </label>
            <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              O que você aprendeu de novo? Quais foram as principais vitórias técnicas ou pessoais?
            </p>
            <textarea
              rows={3}
              placeholder="Ex: Domínio de migrações Flyway e arquitetura limpa em Java 27..."
              value={learnings}
              onChange={(e) => setLearnings(e.target.value)}
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '12px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
          </div>

          {/* 3. Dificuldades */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} color="var(--negative)" />
              3. Dificuldades & Bloqueios
            </label>
            <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              O que causou atrito ou atraso? O que deve ser mitigado ou evitado?
            </p>
            <textarea
              rows={3}
              placeholder="Ex: Interrupções no meio da tarde reduziram o tempo de deep work..."
              value={difficulties}
              onChange={(e) => setDifficulties(e.target.value)}
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '12px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
          </div>

          {/* 4. Prioridades Próxima Semana */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} color="var(--info)" />
              4. Prioridades para a Próxima Semana
            </label>
            <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              Quais são as 2 ou 3 metas inegociáveis para a semana que vem?
            </p>
            <textarea
              rows={3}
              placeholder="Ex: 1. Finalizar Second Brain em Markdown; 2. Integrar busca global..."
              value={prioritiesNextWeek}
              onChange={(e) => setPrioritiesNextWeek(e.target.value)}
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text)',
                padding: '12px',
                fontSize: 'var(--fs-sm)',
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <Button type="submit" variant="primary" disabled={isSaving}>
              <Save size={16} style={{ marginRight: '6px' }} />
              {isSaving ? 'Salvando...' : currentReview ? 'Atualizar Revisão' : 'Registrar Revisão'}
            </Button>
          </div>
        </form>
      </SolidCard>

      {/* Histórico de Revisões Anteriores */}
      {pastReviews.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={16} color="var(--text-muted)" />
            <h3 style={{ margin: 0, fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--text)' }}>
              Histórico de Revisões Passadas ({pastReviews.length})
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {pastReviews.map((rev) => (
              <SolidCard key={rev.id} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--text)' }}>
                    Semana {formatDay(rev.weekStartDate)} até {formatDay(rev.weekEndDate)}
                  </span>
                  <Badge variant="neutral">{new Date(rev.createdAt).toLocaleDateString('pt-BR')}</Badge>
                </div>
                <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                  {rev.summary}
                </p>
                {rev.prioritiesNextWeek && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--accent)', backgroundColor: 'var(--nested)', padding: '6px 10px', borderRadius: 'var(--radius-xs)' }}>
                    <strong>Prioridades definidas:</strong> {rev.prioritiesNextWeek}
                  </div>
                )}
              </SolidCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
