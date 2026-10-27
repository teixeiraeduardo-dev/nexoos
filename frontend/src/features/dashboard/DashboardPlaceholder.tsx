import React from 'react';
import {
  CheckCircle2,
  Database,
  Shield,
  Layers,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const DashboardPlaceholder: React.FC = () => {
  const { user } = useAuth();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '1200px' }}>
      {/* Banner de Boas-Vindas e Status Geral */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          borderBottom: '1px solid var(--border)',
          paddingBottom: 'var(--space-5)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700 }}>
              Olá, {user?.displayName || 'Usuário'}
            </h2>
            <Badge variant="accent">Fundação Ativa</Badge>
          </div>
          <p style={{ fontSize: 'var(--fs-base)', color: 'var(--text-muted)' }}>
            Seu ambiente NexoOS está operacional, conectado ao PostgreSQL local e protegido por autenticação segura.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 12px',
              fontSize: 'var(--fs-xs)',
              color: 'var(--positive)',
            }}
          >
            <CheckCircle2 size={14} />
            <span>Sistema Local Operacional</span>
          </div>
        </div>
      </div>

      {/* Grid de KPIs Técnicos e de Fundação */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-4)' }}>
        {/* Card Banco de Dados */}
        <Card variant="surface">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Persistência
            </span>
            <Database size={16} color="var(--accent)" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
            PostgreSQL 18
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--positive)' }} />
            <span>Porta 5432 · Migrações Flyway OK</span>
          </div>
        </Card>

        {/* Card Segurança */}
        <Card variant="surface">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Segurança & Sessão
            </span>
            <Shield size={16} color="var(--positive)" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
            BCrypt + HttpOnly
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            <span>SameSite=Lax · Proteção CSRF</span>
          </div>
        </Card>

        {/* Card Arquitetura */}
        <Card variant="surface">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Monólito Modular
            </span>
            <Layers size={16} color="var(--info)" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
            Spring Boot + React
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            <span>Java 23 / 27 · Vite 5 · TypeScript</span>
          </div>
        </Card>

        {/* Card Identidade Visual */}
        <Card variant="surface">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', fontWeight: 500 }}>
              Design Direction
            </span>
            <Sparkles size={16} color="var(--warning)" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
            Data Terminal Dark
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
            <span>Public Sans · JetBrains Mono</span>
          </div>
        </Card>
      </div>

      {/* Seção Próximas Fases e Status da Implementação */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
        {/* Painel do Roadmap */}
        <Card variant="surface">
          <h3 style={{ fontSize: 'var(--fs-md)', fontWeight: 600, marginBottom: '16px' }}>
            Evolução do Sistema — Fase 1 Concluída com Sucesso
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                backgroundColor: 'var(--raised)',
                borderRadius: 'var(--radius-sm)',
                borderLeft: '3px solid var(--accent)',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--text)' }}>
                  Fase 1: Fundação Técnica & Autenticação
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: '2px' }}>
                  PostgreSQL 18, Flyway V1, Spring Security, Setup Inicial sem senhas embutidas, Layout Shell.
                </div>
              </div>
              <Badge variant="positive">Concluída</Badge>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                backgroundColor: 'var(--surface)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--text)' }}>
                  Fase 2: LifeOS — Produtividade Diária
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: '2px' }}>
                  CRUD completo de Tarefas, Projetos, Objetivos, Hábitos com histórico de dias e Revisão Semanal.
                </div>
              </div>
              <Badge variant="neutral">Próxima Fase</Badge>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                backgroundColor: 'var(--surface)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.7,
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--text)' }}>
                  Fase 3: Second Brain — Gestão de Conhecimento
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Editor e Preview de Markdown sanitizado (DOMPurify), tags, favoritos e pesquisa real.
                </div>
              </div>
              <Badge variant="neutral">Planejada</Badge>
            </div>
          </div>
        </Card>

        {/* Resumo da Sessão e Atalhos */}
        <Card variant="surface">
          <h3 style={{ fontSize: 'var(--fs-md)', fontWeight: 600, marginBottom: '16px' }}>
            Sessão Ativa
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Usuário Conectado</span>
              <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)', color: 'var(--text)', marginTop: '2px' }}>
                {user?.username} ({user?.displayName})
              </div>
            </div>

            <div>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Perfil de Acesso</span>
              <div style={{ fontWeight: 500, fontSize: 'var(--fs-sm)', color: 'var(--accent)', marginTop: '2px' }}>
                {user?.role}
              </div>
            </div>

            <div>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Instância Backend</span>
              <div className="font-mono" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', marginTop: '2px' }}>
                http://127.0.0.1:8080/api
              </div>
            </div>

            <div style={{ marginTop: '8px', paddingTop: '12px', borderTop: '1px solid var(--rule)' }}>
              <a
                href="/api/swagger-ui.html"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 'var(--fs-xs)',
                  color: 'var(--accent)',
                  fontWeight: 500,
                }}
              >
                <span>Acessar Swagger / OpenAPI 3</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
