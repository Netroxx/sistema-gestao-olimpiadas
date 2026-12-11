import React, { useState } from 'react';
import { Building2, CalendarCheck, MapPin, Plus, Wrench, X } from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { LISTA_MODALIDADES, MODALIDADES_INFO } from '../constants/modalidades';
import { Modalidade } from '../types/domain';
import {
  formatarDataBR,
  obterStatusDisponibilidadeHorarios,
  verificarPermissao,
} from '../services/sgoRules';

export const LocaisAgendaView: React.FC = () => {
  const {
    db,
    usuarioAtual,
    cadastrarLocal,
    alternarStatusLocal,
    alocarLocalCompeticao,
  } = useSgo();

  const ehAdmin = usuarioAtual.perfil === 'ADMINISTRADOR';
  const podeAlocar = verificarPermissao(usuarioAtual.perfil, [
    'ADMINISTRADOR',
    'ORGANIZADOR',
  ]);

  // Consulta de disponibilidade por data/período (US10)
  const [localConsultaId, setLocalConsultaId] = useState(db.locais[0]?.id || '');
  const [dataConsulta, setDataConsulta] = useState('2026-08-07');

  // Alocação rápida (US08)
  const [compAlocarId, setCompAlocarId] = useState(
    db.competicoes.find((c) => c.status === 'AGENDADA')?.id || ''
  );
  const [novoLocalAlocarId, setNovoLocalAlocarId] = useState(
    db.locais.find((l) => l.status === 'ATIVO')?.id || ''
  );

  // Modal Cadastro de Local (US09)
  const [modalNovoLocal, setModalNovoLocal] = useState(false);
  const [nome, setNome] = useState('');
  const [endereco, setEndereco] = useState('');
  const [cidade, setCidade] = useState('Vila Olímpica Central');
  const [capacidade, setCapacidade] = useState(12000);
  const [mods, setMods] = useState<Modalidade[]>(['VOLEI']);

  const salvarLocal = (e: React.FormEvent) => {
    e.preventDefault();
    const res = cadastrarLocal({
      nome,
      endereco,
      cidade,
      capacidade,
      modalidadesSuportadas: mods,
    });
    if (res.sucesso) {
      setNome('');
      setEndereco('');
      setModalNovoLocal(false);
    }
  };

  const localSelecionado =
    db.locais.find((l) => l.id === localConsultaId) || db.locais[0];

  const slotsDisponibilidade = localSelecionado
    ? obterStatusDisponibilidadeHorarios(localSelecionado, db.competicoes, dataConsulta)
    : [];

  const agendaCompletaLocal = db.competicoes
    .filter((c) => c.localId === localSelecionado?.id && c.status !== 'CANCELADA')
    .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`));

  return (
    <div>
      {/* Cabeçalho e Ação de Cadastro (US09) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div>
          <h3 style={{ fontSize: '1.05rem' }}>Infraestrutura & Arenas Olímpicas ({db.locais.length})</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Gerencie locais ativos, manutenção preventiva, alocação sem conflitos e grade de horários.
          </p>
        </div>
        {ehAdmin && (
          <button className="btn btn-primary" onClick={() => setModalNovoLocal(true)}>
            <Plus size={16} /> Cadastrar Novo Local
          </button>
        )}
      </div>

      {/* Cards de Arenas */}
      <div className="grid-equal" style={{ marginBottom: 22 }}>
        {db.locais.map((local) => {
          const qtdComp = db.competicoes.filter((c) => c.localId === local.id).length;
          return (
            <div key={local.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{local.nome}</h4>
                  <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    {local.endereco} — {local.cidade}
                  </div>
                </div>
                <span
                  className={`badge ${
                    local.status === 'ATIVO' ? 'badge-finalizada' : 'badge-manutencao'
                  }`}
                >
                  {local.status === 'ATIVO' ? '● Ativo' : '⚠ Manutenção'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-color)',
                  fontSize: '0.83rem',
                }}
              >
                <span>
                  Capacidade: <strong>{local.capacidade.toLocaleString('pt-BR')}</strong>
                </span>
                <span>
                  Eventos alocados: <strong>{qtdComp}</strong>
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                <div className="chip-group">
                  {local.modalidadesSuportadas.map((m) => (
                    <span key={m} className="badge badge-agendada">
                      {MODALIDADES_INFO[m].icone} {MODALIDADES_INFO[m].nome}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setLocalConsultaId(local.id)}
                  >
                    Ver Agenda
                  </button>
                  {ehAdmin && (
                    <button
                      className="btn btn-secondary btn-sm"
                      title="Alternar modo manutenção (US09)"
                      onClick={() => alternarStatusLocal(local.id)}
                    >
                      <Wrench size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Painel Duplo: Verificador de Disponibilidade (US10) + Alocador de Local (US08) */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <CalendarCheck size={19} color="#0284c7" />
              Verificar Disponibilidade de Local em Tempo Real (US10)
            </div>
          </div>

          <div className="form-grid" style={{ marginBottom: 14 }}>
            <div className="field">
              <label>Selecionar Local</label>
              <select
                className="select"
                value={localConsultaId}
                onChange={(e) => setLocalConsultaId(e.target.value)}
              >
                {db.locais.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome} {l.status !== 'ATIVO' ? '(Manutenção)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Data para Consulta</label>
              <input
                type="date"
                className="input"
                value={dataConsulta}
                onChange={(e) => setDataConsulta(e.target.value)}
              />
            </div>
          </div>

          {localSelecionado?.status === 'MANUTENCAO' && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: 'rgba(238,51,78,0.1)',
                color: '#e11d48',
                fontSize: '0.84rem',
                fontWeight: 600,
                marginBottom: 12,
              }}
            >
              Este local está marcado como INATIVO PARA MANUTENÇÃO. Todos os horários estão bloqueados para novas alocações.
            </div>
          )}

          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Grade de Horários em {formatarDataBR(dataConsulta)}:
          </div>
          <div className="slots-grid">
            {slotsDisponibilidade.map((slot) => (
              <div
                key={slot.horario}
                className={`slot-box ${slot.ocupado ? 'slot-busy' : 'slot-free'}`}
              >
                <div style={{ fontWeight: 800 }}>{slot.horario}</div>
                {slot.ocupado ? (
                  <div style={{ fontSize: '0.73rem', color: '#e11d48', marginTop: 2 }}>
                    {slot.competicao ? `Ocupado: ${slot.competicao.titulo}` : 'Indisponível'}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.74rem', color: '#059669', marginTop: 2 }}>
                    ✓ Horário Livre
                  </div>
                )}
              </div>
            ))}
          </div>

          <h4 style={{ fontSize: '0.88rem', marginTop: 20, marginBottom: 8 }}>
            Agenda Completa Alocada em {localSelecionado?.nome} ({agendaCompletaLocal.length})
          </h4>
          {agendaCompletaLocal.length === 0 ? (
            <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
              Nenhuma competição alocada neste local.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {agendaCompletaLocal.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 9,
                    background: 'var(--bg-surface-alt)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.83rem',
                  }}
                >
                  <span>
                    <strong>{c.titulo}</strong>
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {formatarDataBR(c.data)} às {c.horario}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alocar Local para Competição (US08) */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Building2 size={19} color="#7c3aed" />
              Alocar / Realocar Local de Competição (US08)
            </div>
          </div>
          <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
            O sistema verifica automaticamente conflitos de data/horário e impede alocação em locais em manutenção.
          </p>

          <div className="field" style={{ marginBottom: 14 }}>
            <label>Competição Futura</label>
            <select
              className="select"
              value={compAlocarId}
              onChange={(e) => setCompAlocarId(e.target.value)}
            >
              {db.competicoes
                .filter((c) => c.status !== 'FINALIZADA')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titulo} ({formatarDataBR(c.data)} às {c.horario})
                  </option>
                ))}
            </select>
          </div>

          <div className="field" style={{ marginBottom: 18 }}>
            <label>Arena Destino (Ativa)</label>
            <select
              className="select"
              value={novoLocalAlocarId}
              onChange={(e) => setNovoLocalAlocarId(e.target.value)}
            >
              {db.locais.map((l) => (
                <option key={l.id} value={l.id} disabled={l.status !== 'ATIVO'}>
                  {l.nome} {l.status !== 'ATIVO' ? '(Inativo - Manutenção)' : ''}
                </option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={!podeAlocar || !compAlocarId}
            onClick={() => alocarLocalCompeticao(compAlocarId, novoLocalAlocarId)}
          >
            Validar Disponibilidade e Confirmar Alocação
          </button>
        </div>
      </div>

      {/* Modal Novo Local (US09) */}
      {modalNovoLocal && (
        <div className="modal-backdrop" onClick={() => setModalNovoLocal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cadastrar Novo Local Olímpico (US09)</h3>
              <button className="icon-btn" onClick={() => setModalNovoLocal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={salvarLocal}>
              <div className="form-grid">
                <div className="field form-full">
                  <label>Nome Oficial da Arena / Local *</label>
                  <input
                    className="input"
                    required
                    placeholder="Ex: Velódromo Nacional Olímpico"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </div>
                <div className="field form-full">
                  <label>Endereço Completo *</label>
                  <input
                    className="input"
                    required
                    placeholder="Ex: Av. Esportiva Norte, 900"
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Cidade / Setor</label>
                  <input
                    className="input"
                    value={cidade}
                    onChange={(e) => setCidade(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Capacidade Máxima *</label>
                  <input
                    type="number"
                    min={500}
                    required
                    className="input"
                    value={capacidade}
                    onChange={(e) => setCapacidade(Number(e.target.value))}
                  />
                </div>
                <div className="field form-full">
                  <label>Modalidades Suportadas</label>
                  <div className="chip-group" style={{ marginTop: 4 }}>
                    {LISTA_MODALIDADES.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        className={`chip ${mods.includes(m.id) ? 'selected' : ''}`}
                        onClick={() =>
                          setMods((prev) =>
                            prev.includes(m.id)
                              ? prev.filter((x) => x !== m.id)
                              : [...prev, m.id]
                          )
                        }
                      >
                        {m.icone} {m.nome}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalNovoLocal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Cadastrar Local
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
