import React, { useMemo, useState } from 'react';
import {
  Award,
  Eye,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { LISTA_MODALIDADES, MODALIDADES_INFO } from '../constants/modalidades';
import { Atleta, Modalidade } from '../types/domain';
import {
  calcularIdade,
  competicaoJaIniciou,
  formatarDataBR,
  formatarDataHoraBR,
  verificarPermissao,
} from '../services/sgoRules';

export const AtletasInscricoesView: React.FC = () => {
  const {
    db,
    usuarioAtual,
    cadastrarAtleta,
    inscreverAtleta,
    cancelarInscricao,
  } = useSgo();

  const podeCadastrarAtleta = usuarioAtual.perfil === 'ADMINISTRADOR';
  const podeGerenciarInscricao = verificarPermissao(usuarioAtual.perfil, [
    'ADMINISTRADOR',
    'ORGANIZADOR',
    'DELEGACAO',
  ]);

  // Busca por nome ou código credencial (US07)
  const [busca, setBusca] = useState('');
  const [filtroPais, setFiltroPais] = useState('TODOS');
  const [filtroMod, setFiltroMod] = useState('TODAS');

  // Perfil selecionado (US07)
  const [atletaSelecionado, setAtletaSelecionado] = useState<Atleta | null>(null);

  // Modal Cadastro de Atleta (US06)
  const [modalNovoAtleta, setModalNovoAtleta] = useState(false);
  const [nome, setNome] = useState('');
  const [paisId, setPaisId] = useState('BRA');
  const [dataNascimento, setDataNascimento] = useState('2002-06-15');
  const [genero, setGenero] = useState<'Masculino' | 'Feminino'>('Feminino');
  const [modsSelecionadas, setModsSelecionadas] = useState<Modalidade[]>(['NATACAO']);

  // Modal Inscrição em Competição (US04)
  const [modalInscricao, setModalInscricao] = useState(false);
  const [atletaInscId, setAtletaInscId] = useState(db.atletas[0]?.id || '');
  const [compInscId, setCompInscId] = useState(
    db.competicoes.find((c) => c.status === 'AGENDADA')?.id || ''
  );

  // Confirmação de cancelamento (US05)
  const [inscricaoCancelandoId, setInscricaoCancelandoId] = useState<string | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState('Substituição tática da delegação');

  const toggleModalidadeForm = (m: Modalidade) => {
    setModsSelecionadas((prev) =>
      prev.includes(m) ? prev.filter((item) => item !== m) : [...prev, m]
    );
  };

  const salvarNovoAtleta = (e: React.FormEvent) => {
    e.preventDefault();
    const res = cadastrarAtleta({
      nome,
      paisId,
      dataNascimento,
      genero,
      modalidades: modsSelecionadas,
    });
    if (res.sucesso) {
      setNome('');
      setModalNovoAtleta(false);
    }
  };

  const salvarInscricao = (e: React.FormEvent) => {
    e.preventDefault();
    const res = inscreverAtleta(atletaInscId, compInscId);
    if (res.sucesso) {
      setModalInscricao(false);
    }
  };

  const confirmarCancelamento = () => {
    if (!inscricaoCancelandoId) return;
    cancelarInscricao(inscricaoCancelandoId, motivoCancelamento);
    setInscricaoCancelandoId(null);
  };

  const atletasFiltrados = useMemo(() => {
    return db.atletas.filter((a) => {
      const q = busca.trim().toLowerCase();
      if (
        q &&
        !a.nome.toLowerCase().includes(q) &&
        !a.codigoCredencial.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (filtroPais !== 'TODOS' && a.paisId !== filtroPais) return false;
      if (filtroMod !== 'TODAS' && !a.modalidades.includes(filtroMod as Modalidade)) {
        return false;
      }
      return true;
    });
  }, [db.atletas, busca, filtroPais, filtroMod]);

  // Calcula medalhas de um atleta para o perfil (US07)
  const obterMedalhasAtleta = (atletaId: string) => {
    const conquistas: Array<{ tipo: 'OURO' | 'PRATA' | 'BRONZE'; prova: string; marca: string; data: string }> = [];
    for (const r of db.resultados) {
      const comp = db.competicoes.find((c) => c.id === r.competicaoId);
      if (!comp) continue;
      if (r.atletaOuroId === atletaId) {
        conquistas.push({ tipo: 'OURO', prova: comp.titulo, marca: r.marcaOuro, data: comp.data });
      } else if (r.atletaPrataId === atletaId) {
        conquistas.push({ tipo: 'PRATA', prova: comp.titulo, marca: r.marcaPrata, data: comp.data });
      } else if (r.atletaBronzeId === atletaId) {
        conquistas.push({ tipo: 'BRONZE', prova: comp.titulo, marca: r.marcaBronze, data: comp.data });
      }
    }
    return conquistas;
  };

  const competicoesAgendadas = db.competicoes.filter((c) => c.status === 'AGENDADA');

  return (
    <div>
      {/* Barra de Busca e Ações */}
      <div className="filter-bar">
        <div className="field" style={{ flex: 1.6 }}>
          <label>Consultar por Nome ou Código do Atleta (US07)</label>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Ex: Rebeca Andrade ou OLY-BRA-001..."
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
          <label>Delegação / País</label>
          <select
            className="select"
            value={filtroPais}
            onChange={(e) => setFiltroPais(e.target.value)}
          >
            <option value="TODOS">Todos os países</option>
            {db.paises.map((p) => (
              <option key={p.id} value={p.id}>
                {p.bandeira} {p.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Modalidade</label>
          <select
            className="select"
            value={filtroMod}
            onChange={(e) => setFiltroMod(e.target.value)}
          >
            <option value="TODAS">Todas</option>
            {LISTA_MODALIDADES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.icone} {m.nome}
              </option>
            ))}
          </select>
        </div>

        {podeGerenciarInscricao && (
          <button
            className="btn btn-secondary"
            onClick={() => {
              setAtletaInscId(db.atletas[0]?.id || '');
              setCompInscId(competicoesAgendadas[0]?.id || '');
              setModalInscricao(true);
            }}
          >
            <UserCheck size={16} /> Inscrever em Prova
          </button>
        )}

        {podeCadastrarAtleta && (
          <button className="btn btn-primary" onClick={() => setModalNovoAtleta(true)}>
            <UserPlus size={16} /> Cadastrar Atleta
          </button>
        )}
      </div>

      {/* Lista de Atletas */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div className="card-title">
            <Users size={19} color="#0284c7" />
            Atletas Credenciados ({atletasFiltrados.length})
          </div>
        </div>

        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Atleta</th>
                <th>País</th>
                <th>Idade</th>
                <th>Modalidades</th>
                <th>Medalhas</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {atletasFiltrados.map((atleta) => {
                const pais = db.paises.find((p) => p.id === atleta.paisId);
                const medalhas = obterMedalhasAtleta(atleta.id);
                const ouro = medalhas.filter((m) => m.tipo === 'OURO').length;
                const prata = medalhas.filter((m) => m.tipo === 'PRATA').length;
                const bronze = medalhas.filter((m) => m.tipo === 'BRONZE').length;

                return (
                  <tr key={atleta.id}>
                    <td>
                      <code
                        style={{
                          fontSize: '0.78rem',
                          padding: '3px 7px',
                          borderRadius: 6,
                          background: 'var(--bg-surface-alt)',
                          fontWeight: 700,
                        }}
                      >
                        {atleta.codigoCredencial}
                      </code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{atleta.nome}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {atleta.genero} • Nasc. {formatarDataBR(atleta.dataNascimento)}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '1.1rem', marginRight: 6 }}>{pais?.bandeira}</span>
                      <strong>{pais?.nome}</strong>
                    </td>
                    <td>{calcularIdade(atleta.dataNascimento)} anos</td>
                    <td>
                      <div className="chip-group">
                        {atleta.modalidades.map((m) => (
                          <span key={m} className="badge badge-agendada">
                            {MODALIDADES_INFO[m].icone} {MODALIDADES_INFO[m].nome}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      {medalhas.length === 0 ? (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>
                      ) : (
                        <div style={{ display: 'flex', gap: 6 }}>
                          {ouro > 0 && <span className="medal-pill medal-gold">🥇 {ouro}</span>}
                          {prata > 0 && <span className="medal-pill medal-silver">🥈 {prata}</span>}
                          {bronze > 0 && <span className="medal-pill medal-bronze">🥉 {bronze}</span>}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setAtletaSelecionado(atleta)}
                        >
                          <Eye size={14} /> Perfil
                        </button>
                        {podeGerenciarInscricao && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setAtletaInscId(atleta.id);
                              setCompInscId(competicoesAgendadas[0]?.id || '');
                              setModalInscricao(true);
                            }}
                          >
                            <Plus size={14} /> Inscrever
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

      {/* Quadro Geral de Inscrições & Histórico de Cancelamentos (US04 e US05) */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Award size={19} color="#059669" />
            Controle de Inscrições e Histórico de Auditoria ({db.inscricoes.length})
          </div>
        </div>
        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Atleta</th>
                <th>Competição</th>
                <th>Data da Prova</th>
                <th>Status da Inscrição</th>
                <th>Registrado por</th>
                <th style={{ textAlign: 'right' }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {[...db.inscricoes]
                .reverse()
                .slice(0, 18)
                .map((insc) => {
                  const atleta = db.atletas.find((a) => a.id === insc.atletaId);
                  const comp = db.competicoes.find((c) => c.id === insc.competicaoId);
                  const pais = db.paises.find((p) => p.id === insc.paisRepresentadoId);
                  const podeCancelar =
                    podeGerenciarInscricao &&
                    insc.status === 'CONFIRMADA' &&
                    comp &&
                    comp.status === 'AGENDADA' &&
                    !competicaoJaIniciou(comp);

                  return (
                    <tr key={insc.id}>
                      <td>
                        <strong>
                          {pais?.bandeira} {atleta?.nome}
                        </strong>
                      </td>
                      <td>{comp?.titulo}</td>
                      <td>
                        {comp ? `${formatarDataBR(comp.data)} às ${comp.horario}` : '-'}
                      </td>
                      <td>
                        {insc.status === 'CONFIRMADA' ? (
                          <span className="badge badge-finalizada">Confirmada</span>
                        ) : (
                          <div>
                            <span className="badge badge-cancelada">Cancelada</span>
                            {insc.motivoCancelamento && (
                              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                                {insc.motivoCancelamento}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {insc.registradoPor}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {podeCancelar && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => setInscricaoCancelandoId(insc.id)}
                          >
                            <Trash2 size={13} /> Cancelar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Perfil Completo do Atleta (US07) */}
      {atletaSelecionado && (
        <div className="modal-backdrop" onClick={() => setAtletaSelecionado(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const pais = db.paises.find((p) => p.id === atletaSelecionado.paisId);
              const medalhas = obterMedalhasAtleta(atletaSelecionado.id);
              const inscricoesAtleta = db.inscricoes.filter(
                (i) => i.atletaId === atletaSelecionado.id
              );

              return (
                <>
                  <div className="modal-header">
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                        {atletaSelecionado.codigoCredencial}
                      </span>
                      <h3>
                        {pais?.bandeira} {atletaSelecionado.nome}
                      </h3>
                    </div>
                    <button className="icon-btn" onClick={() => setAtletaSelecionado(null)}>
                      <X size={18} />
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 12,
                      padding: 14,
                      borderRadius: 12,
                      background: 'var(--bg-surface-alt)',
                      marginBottom: 16,
                      fontSize: '0.86rem',
                    }}
                  >
                    <div>
                      <strong>País Representado:</strong> {pais?.nome} ({pais?.codigoISO})
                    </div>
                    <div>
                      <strong>Nascimento:</strong> {formatarDataBR(atletaSelecionado.dataNascimento)} (
                      {calcularIdade(atletaSelecionado.dataNascimento)} anos)
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <strong>Modalidades Habilitadas:</strong>{' '}
                      {atletaSelecionado.modalidades
                        .map((m) => `${MODALIDADES_INFO[m].icone} ${MODALIDADES_INFO[m].nome}`)
                        .join(', ')}
                    </div>
                  </div>

                  <h4 style={{ fontSize: '0.92rem', marginBottom: 8 }}>
                    🏅 Histórico de Medalhas Conquistadas ({medalhas.length})
                  </h4>
                  {medalhas.length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                      Nenhuma medalha registrada até o momento.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                      {medalhas.map((m, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '9px 12px',
                            borderRadius: 10,
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.85rem',
                          }}
                        >
                          <span>
                            {m.tipo === 'OURO' ? '🥇 Ouro' : m.tipo === 'PRATA' ? '🥈 Prata' : '🥉 Bronze'} —{' '}
                            <strong>{m.prova}</strong>
                          </span>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {m.marca} ({formatarDataBR(m.data)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <h4 style={{ fontSize: '0.92rem', marginBottom: 8 }}>
                    📋 Competições Inscritas / Participações ({inscricoesAtleta.length})
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {inscricoesAtleta.map((ins) => {
                      const comp = db.competicoes.find((c) => c.id === ins.competicaoId);
                      return (
                        <div
                          key={ins.id}
                          style={{
                            padding: '9px 12px',
                            borderRadius: 10,
                            background: 'var(--bg-surface-alt)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '0.84rem',
                          }}
                        >
                          <div>
                            <strong>{comp?.titulo}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {comp ? `${formatarDataBR(comp.data)} às ${comp.horario}` : ''}
                            </div>
                          </div>
                          <span
                            className={`badge ${
                              ins.status === 'CANCELADA'
                                ? 'badge-cancelada'
                                : comp?.status === 'FINALIZADA'
                                ? 'badge-finalizada'
                                : 'badge-agendada'
                            }`}
                          >
                            {ins.status === 'CANCELADA'
                              ? 'Inscrição Cancelada'
                              : comp?.status === 'FINALIZADA'
                              ? 'Participação Concluída'
                              : 'Inscrito'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal Cadastrar Novo Atleta (US06) */}
      {modalNovoAtleta && (
        <div className="modal-backdrop" onClick={() => setModalNovoAtleta(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cadastrar Novo Atleta (US06)</h3>
              <button className="icon-btn" onClick={() => setModalNovoAtleta(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={salvarNovoAtleta}>
              <div className="form-grid">
                <div className="field form-full">
                  <label>Nome Completo *</label>
                  <input
                    className="input"
                    required
                    placeholder="Ex: Alison dos Santos"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>País de Origem *</label>
                  <select
                    className="select"
                    value={paisId}
                    onChange={(e) => setPaisId(e.target.value)}
                  >
                    {db.paises.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.bandeira} {p.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Gênero *</label>
                  <select
                    className="select"
                    value={genero}
                    onChange={(e) => setGenero(e.target.value as 'Masculino' | 'Feminino')}
                  >
                    <option value="Feminino">Feminino</option>
                    <option value="Masculino">Masculino</option>
                  </select>
                </div>

                <div className="field form-full">
                  <label>Data de Nascimento * (Valida idade mínima da modalidade)</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                  />
                </div>

                <div className="field form-full">
                  <label>Modalidades Esportivas (selecione uma ou mais)</label>
                  <div className="chip-group" style={{ marginTop: 4 }}>
                    {LISTA_MODALIDADES.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        className={`chip ${modsSelecionadas.includes(m.id) ? 'selected' : ''}`}
                        onClick={() => toggleModalidadeForm(m.id)}
                      >
                        {m.icone} {m.nome} (mín. {m.idadeMinima}a)
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalNovoAtleta(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Cadastrar Atleta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Inscrever Atleta em Competição (US04) */}
      {modalInscricao && (
        <div className="modal-backdrop" onClick={() => setModalInscricao(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Inscrever Atleta em Competição (US04)</h3>
              <button className="icon-btn" onClick={() => setModalInscricao(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={salvarInscricao}>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Atleta Previamente Cadastrado *</label>
                <select
                  className="select"
                  value={atletaInscId}
                  onChange={(e) => setAtletaInscId(e.target.value)}
                >
                  {db.atletas.map((a) => {
                    const p = db.paises.find((pais) => pais.id === a.paisId);
                    return (
                      <option key={a.id} value={a.id}>
                        {p?.bandeira} {a.nome} ({a.codigoCredencial})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="field" style={{ marginBottom: 18 }}>
                <label>Competição Futura Disponível *</label>
                <select
                  className="select"
                  value={compInscId}
                  onChange={(e) => setCompInscId(e.target.value)}
                >
                  {competicoesAgendadas.map((c) => {
                    const m = MODALIDADES_INFO[c.modalidade];
                    return (
                      <option key={c.id} value={c.id}>
                        {m.icone} {c.titulo} — {formatarDataBR(c.data)} às {c.horario}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalInscricao(false)}
                >
                  Fechar
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirmar Inscrição Oficial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Cancelamento de Inscrição (US05) */}
      {inscricaoCancelandoId && (
        <div className="modal-backdrop" onClick={() => setInscricaoCancelandoId(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirmar Cancelamento de Inscrição (US05)</h3>
              <button className="icon-btn" onClick={() => setInscricaoCancelandoId(null)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              A vaga será liberada imediatamente para novos atletas e o registro permanecerá salvo para auditoria.
            </p>
            <div className="field" style={{ marginBottom: 18 }}>
              <label>Motivo do Cancelamento</label>
              <input
                className="input"
                value={motivoCancelamento}
                onChange={(e) => setMotivoCancelamento(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn btn-secondary"
                onClick={() => setInscricaoCancelandoId(null)}
              >
                Voltar
              </button>
              <button className="btn btn-danger" onClick={confirmarCancelamento}>
                Confirmar Cancelamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
