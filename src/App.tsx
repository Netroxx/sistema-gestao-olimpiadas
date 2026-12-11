import React, { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  LayoutDashboard,
  LogIn,
  MapPin,
  Medal,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { SgoProvider, useSgo } from './context/SgoContext';
import { PERFIS_LABELS } from './constants/modalidades';
import { DashboardView } from './components/DashboardView';
import { CompeticoesView } from './components/CompeticoesView';
import { AtletasInscricoesView } from './components/AtletasInscricoesView';
import { LocaisAgendaView } from './components/LocaisAgendaView';
import { ResultadosRecordesView } from './components/ResultadosRecordesView';
import { QuadroMedalhasView } from './components/QuadroMedalhasView';
import { AuditoriaUsuariosView } from './components/AuditoriaUsuariosView';
import { LoginModal } from './components/LoginModal';

type AbaSistema =
  | 'dashboard'
  | 'competicoes'
  | 'atletas'
  | 'locais'
  | 'resultados'
  | 'medalhas'
  | 'auditoria';

const TITULOS_ABAS: Record<AbaSistema, { titulo: string; subtitulo: string }> = {
  dashboard: {
    titulo: 'Painel Olímpico em Tempo Real',
    subtitulo: 'Visão consolidada de competições, atletas, arenas, recordes e medalhas',
  },
  competicoes: {
    titulo: 'Gestão de Competições & Calendário',
    subtitulo: 'Cadastro, edição com notificação automática, validação de conflitos e filtros (US01–US03)',
  },
  atletas: {
    titulo: 'Atletas, Delegações & Inscrições',
    subtitulo: 'Credenciamento com validação etária, perfil olímpico e controle de vagas (US04–US07)',
  },
  locais: {
    titulo: 'Arenas Olímpicas & Disponibilidade',
    subtitulo: 'Cadastro de locais, status de manutenção, alocação e grade de horários (US08–US10)',
  },
  resultados: {
    titulo: 'Resultados Oficiais & Recordes Olímpicos',
    subtitulo: 'Homologação de pódio pela arbitragem e mural de recordes (US11–US12)',
  },
  medalhas: {
    titulo: 'Quadro de Medalhas & Relatórios',
    subtitulo: 'Ranking oficial por país, filtros dinâmicos, gráficos e exportação PDF/CSV (US13–US14)',
  },
  auditoria: {
    titulo: 'Autenticação, Perfis (RBAC) & Auditoria',
    subtitulo: 'Controle de acesso por perfil, bloqueio de segurança e histórico completo (US15)',
  },
};

const MainShell: React.FC = () => {
  const {
    db,
    usuarioAtual,
    toasts,
    removerToast,
    trocarPerfilRapido,
    marcarNotificacoesLidas,
  } = useSgo();

  const [abaAtiva, setAbaAtiva] = useState<AbaSistema>('dashboard');
  const [temaEscuro, setTemaEscuro] = useState<boolean>(() => {
    return localStorage.getItem('sgo_theme') === 'dark';
  });
  const [modalLoginAberto, setModalLoginAberto] = useState(false);
  const [painelNotifAberto, setPainelNotifAberto] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', temaEscuro ? 'dark' : 'light');
    localStorage.setItem('sgo_theme', temaEscuro ? 'dark' : 'light');
  }, [temaEscuro]);

  const naoLidas = db.notificacoes.filter((n) => !n.lida).length;
  const pendentesResultado = db.competicoes.filter(
    (c) => c.status === 'EM_ANDAMENTO'
  ).length;

  const infoAba = TITULOS_ABAS[abaAtiva];
  const infoPerfil = PERFIS_LABELS[usuarioAtual.perfil];

  const iniciaisUsuario = usuarioAtual.nome
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="olympic-rings-bar" aria-hidden="true">
            <span className="ring-dot" style={{ color: '#0081c8' }} />
            <span className="ring-dot" style={{ color: '#fcb131' }} />
            <span className="ring-dot" style={{ color: '#e2e8f0' }} />
            <span className="ring-dot" style={{ color: '#00a651' }} />
            <span className="ring-dot" style={{ color: '#ee334e' }} />
          </div>
          <h1>SGO Olimpíadas</h1>
          <p>Sistema de Gestão Olímpica • v2.0</p>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Operação Olímpica</div>
          <button
            className={`nav-btn ${abaAtiva === 'dashboard' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('dashboard')}
          >
            <LayoutDashboard size={18} />
            Dashboard Geral
          </button>

          <button
            className={`nav-btn ${abaAtiva === 'competicoes' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('competicoes')}
          >
            <Calendar size={18} />
            Competições
            <span className="nav-badge">{db.competicoes.length}</span>
          </button>

          <button
            className={`nav-btn ${abaAtiva === 'atletas' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('atletas')}
          >
            <Users size={18} />
            Atletas & Inscrições
            <span className="nav-badge">{db.atletas.length}</span>
          </button>

          <button
            className={`nav-btn ${abaAtiva === 'locais' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('locais')}
          >
            <MapPin size={18} />
            Locais & Agenda
          </button>

          <div className="nav-section-label">Resultados & Governança</div>
          <button
            className={`nav-btn ${abaAtiva === 'resultados' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('resultados')}
          >
            <Trophy size={18} />
            Resultados & Recordes
            {pendentesResultado > 0 && (
              <span className="nav-badge" style={{ background: '#f59e0b' }}>
                {pendentesResultado}
              </span>
            )}
          </button>

          <button
            className={`nav-btn ${abaAtiva === 'medalhas' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('medalhas')}
          >
            <Medal size={18} />
            Quadro de Medalhas
          </button>

          <button
            className={`nav-btn ${abaAtiva === 'auditoria' ? 'active' : ''}`}
            onClick={() => setAbaAtiva('auditoria')}
          >
            <ShieldCheck size={18} />
            Usuários & Auditoria
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{iniciaisUsuario}</div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {usuarioAtual.nome}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600 }}>
                {infoPerfil.nome}
              </div>
            </div>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.08)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.14)',
            }}
            onClick={() => setModalLoginAberto(true)}
          >
            <LogIn size={14} /> Autenticar / Trocar Conta
          </button>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <h2>{infoAba.titulo}</h2>
            <p>{infoAba.subtitulo}</p>
          </div>

          <div className="topbar-actions">
            {/* Seletor rápido de perfil para avaliação das Histórias de Usuário */}
            <select
              className="select"
              style={{ fontSize: '0.8rem', padding: '7px 10px' }}
              value={usuarioAtual.id}
              onChange={(e) => trocarPerfilRapido(e.target.value)}
              title="Alternador rápido de perfil (US15)"
            >
              {db.usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  Perfil: {PERFIS_LABELS[u.perfil].nome} ({u.nome.split(' ')[0]})
                </option>
              ))}
            </select>

            {/* Notificações */}
            <div style={{ position: 'relative' }}>
              <button
                className="icon-btn"
                title="Notificações de atletas e recordes"
                onClick={() => {
                  setPainelNotifAberto((v) => !v);
                  if (!painelNotifAberto) marcarNotificacoesLidas();
                }}
              >
                <Bell size={18} />
                {naoLidas > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -4,
                      background: '#ee334e',
                      color: '#fff',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {naoLidas}
                  </span>
                )}
              </button>

              {painelNotifAberto && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 44,
                    width: 340,
                    zIndex: 60,
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <strong style={{ fontSize: '0.88rem' }}>Notificações do Evento</strong>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPainelNotifAberto(false)}
                    >
                      Fechar
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                    {db.notificacoes.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: 'var(--bg-surface-alt)',
                          fontSize: '0.79rem',
                        }}
                      >
                        <div style={{ fontWeight: 700 }}>{n.titulo}</div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                          {n.mensagem}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Alternador Dark / Light Mode */}
            <button
              className="icon-btn"
              title={temaEscuro ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              onClick={() => setTemaEscuro((v) => !v)}
            >
              {temaEscuro ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="content-container">
          {abaAtiva === 'dashboard' && (
            <DashboardView onNavigate={(aba) => setAbaAtiva(aba as AbaSistema)} />
          )}
          {abaAtiva === 'competicoes' && <CompeticoesView />}
          {abaAtiva === 'atletas' && <AtletasInscricoesView />}
          {abaAtiva === 'locais' && <LocaisAgendaView />}
          {abaAtiva === 'resultados' && <ResultadosRecordesView />}
          {abaAtiva === 'medalhas' && <QuadroMedalhasView />}
          {abaAtiva === 'auditoria' && <AuditoriaUsuariosView />}
        </main>
      </div>

      {/* Modal de Login completo (US15) */}
      {modalLoginAberto && <LoginModal onClose={() => setModalLoginAberto(false)} />}

      {/* Toasts */}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item toast-${t.tipo}`}>
            <span>{t.texto}</span>
            <button
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
              }}
              onClick={() => removerToast(t.id)}
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <SgoProvider>
      <MainShell />
    </SgoProvider>
  );
}
