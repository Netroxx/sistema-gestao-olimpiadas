import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Edit3, History, MapPin, Plus, Search, Users, X } from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { LISTA_MODALIDADES, MODALIDADES_INFO } from '../constants/modalidades';
import { Competicao, Modalidade } from '../types/domain';
import {
  formatarDataBR,
  formatarDataHoraBR,
  obterInscritosConfirmados,
  verificarPermissao,
} from '../services/sgoRules';

export const CompeticoesView: React.FC = () => {
  const { db, usuarioAtual, cadastrarCompeticao, editarCompeticao } = useSgo();

  const podeGerenciar = verificarPermissao(usuarioAtual.perfil, [
    'ADMINISTRADOR',
    'ORGANIZADOR',
  ]);

  // Filtros US03
  const [busca, setBusca] = useState('');
  const [filtroModalidade, setFiltroModalidade] = useState<string>('TODAS');
  const [filtroLocal, setFiltroLocal] = useState<string>('TODOS');
  const [filtroData, setFiltroData] = useState<string>('');
  const [filtroFase, setFiltroFase] = useState<'TODAS' | 'FUTURAS' | 'REALIZADAS'>('TODAS');

  // Modal Cadastro / Edição
  const [modalAberto, setModalAberto] = useState(false);
  const [compEditando, setCompEditando] = useState<Competicao | null>(null);
  const [compHistorico, setCompHistorico] = useState<Competicao | null>(null);

  const [titulo, setTitulo] = useState('');
  const [modalidade, setModalidade] = useState<Modalidade>('NATACAO');
  const [categoria, setCategoria] = useState<'Masculino' | 'Feminino' | 'Misto'>('Masculino');
  const [data, setData] = useState('2026-12-24');
  const [horario, setHorario] = useState('16:00');
  const [duracaoMin, setDuracaoMin] = useState(90);
  const [localId, setLocalId] = useState(db.locais[0]?.id || '');
  const [vagasMaximas, setVagasMaximas] = useState(8);
  const [ehFinal, setEhFinal] = useState(true);

  const abrirNovo = () => {
    setCompEditando(null);
    setTitulo('');
    setModalidade('NATACAO');
    setCategoria('Masculino');
    setData('2026-12-24');
    setHorario('16:00');
    setDuracaoMin(90);
    const localAtivo = db.locais.find((l) => l.status === 'ATIVO');
    setLocalId(localAtivo?.id || db.locais[0]?.id || '');
    setVagasMaximas(8);
    setEhFinal(true);
    setModalAberto(true);
  };

  const abrirEdicao = (comp: Competicao) => {
    setCompEditando(comp);
    setTitulo(comp.titulo);
    setModalidade(comp.modalidade);
    setCategoria(comp.categoria);
    setData(comp.data);
    setHorario(comp.horario);
    setDuracaoMin(comp.duracaoMin);
    setLocalId(comp.localId);
    setVagasMaximas(comp.vagasMaximas);
    setEhFinal(comp.ehFinal);
    setModalAberto(true);
  };

  const salvarFormulario = (e: React.FormEvent) => {
    e.preventDefault();
    if (compEditando) {
      const res = editarCompeticao(compEditando.id, {
        titulo,
        data,
        horario,
        duracaoMin,
        localId,
        vagasMaximas,
      });
      if (res.sucesso) setModalAberto(false);
    } else {
      const res = cadastrarCompeticao({
        titulo,
        modalidade,
        categoria,
        data,
        horario,
        duracaoMin,
        localId,
        vagasMaximas,
        ehFinal,
      });
      if (res.sucesso) setModalAberto(false);
    }
  };

  // US03: Ordenação cronológica por data e horário + filtros
  const competicoesFiltradas = useMemo(() => {
    return [...db.competicoes]
      .filter((c) => {
        if (
          busca &&
          !c.titulo.toLowerCase().includes(busca.toLowerCase()) &&
          !MODALIDADES_INFO[c.modalidade].nome.toLowerCase().includes(busca.toLowerCase())
        ) {
          return false;
        }
        if (filtroModalidade !== 'TODAS' && c.modalidade !== filtroModalidade) return false;
        if (filtroLocal !== 'TODOS' && c.localId !== filtroLocal) return false;
        if (filtroData && c.data !== filtroData) return false;
        if (filtroFase === 'REALIZADAS' && c.status !== 'FINALIZADA') return false;
        if (filtroFase === 'FUTURAS' && c.status === 'FINALIZADA') return false;
        return true;
      })
      .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`));
  }, [db.competicoes, busca, filtroModalidade, filtroLocal, filtroData, filtroFase]);

  return (
    <div>
      {/* Barra de Filtros (US03) */}
      <div className="filter-bar">
        <div className="field" style={{ flex: 1.5 }}>
          <label>Buscar Prova ou Modalidade</label>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Ex: 100m Livre, Skate, Judô..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <Search
              size={16}
              style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-muted)' }}
            />
          </div>
        </div>

        <div className="field">
          <label>Modalidade</label>
          <select
            className="select"
            value={filtroModalidade}
            onChange={(e) => setFiltroModalidade(e.target.value)}
          >
            <option value="TODAS">Todas as modalidades</option>
            {LISTA_MODALIDADES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.icone} {m.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Arena / Local</label>
          <select
            className="select"
            value={filtroLocal}
            onChange={(e) => setFiltroLocal(e.target.value)}
          >
            <option value="TODOS">Todos os locais</option>
            {db.locais.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ maxWidth: 170 }}>
          <label>Data Específica</label>
          <input
            type="date"
            className="input"
            value={filtroData}
            onChange={(e) => setFiltroData(e.target.value)}
          />
        </div>

        <div className="field" style={{ maxWidth: 175 }}>
          <label>Situação</label>
          <select
            className="select"
            value={filtroFase}
            onChange={(e) => setFiltroFase(e.target.value as typeof filtroFase)}
          >
            <option value="TODAS">Todas ({db.competicoes.length})</option>
            <option value="FUTURAS">Futuras / Em aberto</option>
            <option value="REALIZADAS">Já realizadas</option>
          </select>
        </div>

        {(busca || filtroModalidade !== 'TODAS' || filtroLocal !== 'TODOS' || filtroData || filtroFase !== 'TODAS') && (
          <button
            className="btn btn-secondary"
            onClick={() => {
              setBusca('');
              setFiltroModalidade('TODAS');
              setFiltroLocal('TODOS');
              setFiltroData('');
              setFiltroFase('TODAS');
            }}
          >
            Limpar
          </button>
        )}

        {podeGerenciar && (
          <button className="btn btn-primary" onClick={abrirNovo}>
            <Plus size={17} /> Nova Competição
          </button>
        )}
      </div>

      {/* Listagem Cronológica com distinção visual entre realizadas e futuras (US03) */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Calendar size={19} color="#0284c7" />
            Calendário Oficial de Competições ({competicoesFiltradas.length})
          </div>
          {!podeGerenciar && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Entre como Organizador ou Administrador para criar/editar competições
            </span>
          )}
        </div>

        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Competição / Modalidade</th>
                <th>Data & Horário</th>
                <th>Local Alocado</th>
                <th>Atletas Inscritos</th>
                <th>Situação</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {competicoesFiltradas.map((comp) => {
                const mod = MODALIDADES_INFO[comp.modalidade];
                const local = db.locais.find((l) => l.id === comp.localId);
                const inscritos = obterInscritosConfirmados(db.inscricoes, comp.id);
                const realizada = comp.status === 'FINALIZADA';

                return (
                  <tr
                    key={comp.id}
                    style={{
                      opacity: realizada ? 0.82 : 1,
                      background: realizada ? 'rgba(16, 185, 129, 0.03)' : undefined,
                    }}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            background: `${mod.cor}18`,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.15rem',
                          }}
                        >
                          {mod.icone}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700 }}>{comp.titulo}</div>
                          <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                            {mod.nome} • {comp.categoria} • Duração {comp.duracaoMin} min
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{formatarDataBR(comp.data)}</div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Clock size={12} /> {comp.horario}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                        <MapPin size={14} color="#0284c7" />
                        {local?.nome || '-'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Cap. {local?.capacidade.toLocaleString('pt-BR')} lugares
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Users size={14} color="var(--text-muted)" />
                        <strong>{inscritos.length}</strong> / {comp.vagasMaximas}
                      </div>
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
                          ? '✓ Realizada'
                          : comp.status === 'EM_ANDAMENTO'
                          ? '⏱ Em Andamento / Pendente'
                          : '📅 Futura / Agendada'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {comp.historicoAlteracoes.length > 0 && (
                          <button
                            className="btn btn-secondary btn-sm"
                            title="Histórico de alterações (US02)"
                            onClick={() => setCompHistorico(comp)}
                          >
                            <History size={14} /> ({comp.historicoAlteracoes.length})
                          </button>
                        )}
                        {podeGerenciar && (
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={realizada}
                            title={
                              realizada
                                ? 'Competições já realizadas não podem ser editadas (US02)'
                                : 'Editar data, horário ou local'
                            }
                            onClick={() => abrirEdicao(comp)}
                          >
                            <Edit3 size={14} /> Editar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Cadastrar / Editar Competição (US01, US02, US08) */}
      {modalAberto && (
        <div className="modal-backdrop" onClick={() => setModalAberto(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{compEditando ? 'Editar Competição (US02)' : 'Cadastrar Nova Competição (US01)'}</h3>
              <button className="icon-btn" onClick={() => setModalAberto(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={salvarFormulario}>
              <div className="form-grid">
                <div className="field form-full">
                  <label>Nome / Prova da Competição *</label>
                  <input
                    className="input"
                    required
                    placeholder="Ex: 200m Borboleta Feminino — Final"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Modalidade Esportiva *</label>
                  <select
                    className="select"
                    disabled={Boolean(compEditando)}
                    value={modalidade}
                    onChange={(e) => setModalidade(e.target.value as Modalidade)}
                  >
                    {LISTA_MODALIDADES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.icone} {m.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Categoria *</label>
                  <select
                    className="select"
                    disabled={Boolean(compEditando)}
                    value={categoria}
                    onChange={(e) =>
                      setCategoria(e.target.value as 'Masculino' | 'Feminino' | 'Misto')
                    }
                  >
                    <option value="Masculino">Masculino</option>
                    <option value="Feminino">Feminino</option>
                    <option value="Misto">Misto</option>
                  </select>
                </div>

                <div className="field">
                  <label>Data *</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Horário de Início *</label>
                  <input
                    type="time"
                    className="input"
                    required
                    value={horario}
                    onChange={(e) => setHorario(e.target.value)}
                  />
                </div>

                <div className="field form-full">
                  <label>Local / Arena Alocada * (Apenas locais ativos)</label>
                  <select
                    className="select"
                    required
                    value={localId}
                    onChange={(e) => setLocalId(e.target.value)}
                  >
                    {db.locais.map((l) => (
                      <option key={l.id} value={l.id} disabled={l.status !== 'ATIVO'}>
                        {l.nome} — Cap. {l.capacidade.toLocaleString('pt-BR')}{' '}
                        {l.status !== 'ATIVO' ? '(EM MANUTENÇÃO - INDISPONÍVEL)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Duração Estimada (min)</label>
                  <input
                    type="number"
                    min={30}
                    max={360}
                    className="input"
                    value={duracaoMin}
                    onChange={(e) => setDuracaoMin(Number(e.target.value))}
                  />
                </div>

                <div className="field">
                  <label>Vagas Máximas de Atletas</label>
                  <input
                    type="number"
                    min={3}
                    max={64}
                    className="input"
                    value={vagasMaximas}
                    onChange={(e) => setVagasMaximas(Number(e.target.value))}
                  />
                </div>
              </div>

              {compEditando && (
                <div
                  style={{
                    marginTop: 14,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(245, 158, 11, 0.12)',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  🔔 Ao alterar data, horário ou local, o histórico será registrado e todos os atletas inscritos receberão uma notificação automática (US02).
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalAberto(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {compEditando ? 'Salvar Alterações' : 'Confirmar Cadastro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Histórico de Alterações (US02) */}
      {compHistorico && (
        <div className="modal-backdrop" onClick={() => setCompHistorico(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Histórico de Alterações — {compHistorico.titulo}</h3>
              <button className="icon-btn" onClick={() => setCompHistorico(null)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {compHistorico.historicoAlteracoes.map((h) => (
                <div
                  key={h.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--bg-surface-alt)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>
                    {h.responsavel} •{' '}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                      {formatarDataHoraBR(h.dataHora)}
                    </span>
                  </div>
                  <div style={{ marginTop: 4, color: 'var(--text-secondary)' }}>{h.descricao}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
