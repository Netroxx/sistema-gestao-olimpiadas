import React from 'react';
import {
  Award,
  Bell,
  Calendar,
  Flame,
  MapPin,
  Medal,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import {
  calcularQuadroMedalhas,
  formatarDataBR,
  formatarDataHoraBR,
  obterInscritosConfirmados,
} from '../services/sgoRules';
import { MODALIDADES_INFO } from '../constants/modalidades';

interface DashboardProps {
  onNavigate: (aba: string) => void;
}

export const DashboardView: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { db } = useSgo();

  const quadro = calcularQuadroMedalhas(
    db.paises,
    db.atletas,
    db.competicoes,
    db.resultados,
    { apenasComMedalhas: true }
  );

  const totalMedalhas = quadro.reduce((acc, l) => acc + l.total, 0);
  const compAgendadas = db.competicoes.filter((c) => c.status === 'AGENDADA');
  const compFinalizadas = db.competicoes.filter((c) => c.status === 'FINALIZADA');
  const inscricoesAtivas = db.inscricoes.filter((i) => i.status === 'CONFIRMADA');
  const locaisAtivos = db.locais.filter((l) => l.status === 'ATIVO');

  const proximasCompeticoes = [...db.competicoes]
    .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`))
    .slice(0, 6);

  return (
    <div>
      {/* KPIs Executivos */}
      <div className="kpi-grid">
        <div className="kpi-card" onClick={() => onNavigate('competicoes')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-label">Competições</div>
            <div className="kpi-value">{db.competicoes.length}</div>
            <div className="kpi-sub">
              {compFinalizadas.length} concluídas • {compAgendadas.length} futuras
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(2,132,199,0.14)', color: '#0284c7' }}>
            <Calendar size={22} />
          </div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('atletas')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-label">Atletas & Inscrições</div>
            <div className="kpi-value">{db.atletas.length}</div>
            <div className="kpi-sub">
              {inscricoesAtivas.length} inscrições confirmadas • {db.paises.length} países
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(16,185,129,0.14)', color: '#059669' }}>
            <Users size={22} />
          </div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('medalhas')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-label">Medalhas Entregues</div>
            <div className="kpi-value">{totalMedalhas}</div>
            <div className="kpi-sub">
              {quadro.length} países medalhistas • {db.recordes.length} recordes OR
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(245,158,11,0.16)', color: '#d97706' }}>
            <Medal size={22} />
          </div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('locais')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-label">Arenas Olímpicas</div>
            <div className="kpi-value">
              {locaisAtivos.length}/{db.locais.length}
            </div>
            <div className="kpi-sub">
              {db.locais.length - locaisAtivos.length} em manutenção preventiva
            </div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(124,58,237,0.14)', color: '#7c3aed' }}>
            <MapPin size={22} />
          </div>
        </div>
      </div>

      {/* Linha Principal: Top Quadro de Medalhas + Recordes & Notificações */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <TrendingUp size={19} color="#0284c7" />
              Top Delegações — Quadro de Medalhas em Tempo Real
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('medalhas')}>
              Ver Relatório Completo
            </button>
          </div>

          {quadro.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Nenhum resultado oficial registrado ainda.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="sgo-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>País</th>
                    <th style={{ textAlign: 'center' }}>🥇</th>
                    <th style={{ textAlign: 'center' }}>🥈</th>
                    <th style={{ textAlign: 'center' }}>🥉</th>
                    <th style={{ textAlign: 'center' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {quadro.slice(0, 6).map((linha) => (
                    <tr key={linha.pais.id}>
                      <td style={{ fontWeight: 800 }}>{linha.posicao}º</td>
                      <td>
                        <span style={{ fontSize: '1.15rem', marginRight: 8 }}>
                          {linha.pais.bandeira}
                        </span>
                        <strong>{linha.pais.nome}</strong>{' '}
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                          ({linha.pais.codigoISO})
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="medal-pill medal-gold">{linha.ouro}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="medal-pill medal-silver">{linha.prata}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="medal-pill medal-bronze">{linha.bronze}</span>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800 }}>{linha.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Coluna Direita: Recordes Olímpicos + Alertas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Flame size={19} color="#ea580c" />
                Recordes Olímpicos (OR)
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('resultados')}>
                Resultados
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {db.recordes.slice(0, 4).map((rec) => {
                const pais = db.paises.find((p) => p.id === rec.paisId);
                const mod = MODALIDADES_INFO[rec.modalidade];
                return (
                  <div
                    key={rec.id}
                    style={{
                      padding: '10px 13px',
                      borderRadius: 10,
                      background: 'var(--bg-surface-alt)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                        {mod.icone} {rec.prova}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {pais?.bandeira} {rec.atletaNome} • {rec.edicao}
                      </div>
                    </div>
                    <span className="badge badge-recorde">{rec.marca}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Bell size={18} color="#0284c7" />
                Central de Avisos & Auditoria Recente
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('auditoria')}>
                Auditoria
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {db.notificacoes.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 10,
                    borderLeft: `4px solid ${
                      n.tipo === 'RECORDE'
                        ? '#f59e0b'
                        : n.tipo === 'ALERTA'
                        ? '#ef4444'
                        : '#0284c7'
                    }`,
                    background: 'var(--bg-surface-alt)',
                    fontSize: '0.82rem',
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
        </div>
      </div>

      {/* Calendário Cronológico Resumido */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Award size={19} color="#059669" />
            Cronograma Oficial de Competições
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('competicoes')}>
            Gerenciar Competições
          </button>
        </div>
        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Modalidade & Prova</th>
                <th>Data & Horário</th>
                <th>Local Alocado</th>
                <th>Inscritos</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {proximasCompeticoes.map((comp) => {
                const mod = MODALIDADES_INFO[comp.modalidade];
                const local = db.locais.find((l) => l.id === comp.localId);
                const inscritos = obterInscritosConfirmados(db.inscricoes, comp.id);
                return (
                  <tr key={comp.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {mod.icone} {comp.titulo}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {mod.nome} • {comp.categoria} {comp.ehFinal ? '• 🏅 Disputa de Medalhas' : ''}
                      </div>
                    </td>
                    <td>
                      <strong>{formatarDataBR(comp.data)}</strong> às {comp.horario}
                    </td>
                    <td>{local?.nome || '-'}</td>
                    <td>
                      <strong>{inscritos.length}</strong> / {comp.vagasMaximas} atletas
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          comp.status === 'FINALIZADA'
                            ? 'badge-finalizada'
                            : comp.status === 'EM_ANDAMENTO'
                            ? 'badge-andamento'
                            : 'badge-agendada'
                        }`}
                      >
                        {comp.status === 'FINALIZADA'
                          ? 'Realizada'
                          : comp.status === 'EM_ANDAMENTO'
                          ? 'Aguardando Resultado'
                          : 'Programada'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
