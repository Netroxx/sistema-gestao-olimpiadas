import React, { useState } from 'react';
import { CheckCircle2, Clock, Flame, Trophy, X } from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { MODALIDADES_INFO } from '../constants/modalidades';
import {
  competicaoJaIniciou,
  formatarDataBR,
  obterInscritosConfirmados,
  verificarPermissao,
} from '../services/sgoRules';

export const ResultadosRecordesView: React.FC = () => {
  const { db, usuarioAtual, registrarResultado } = useSgo();

  const podeRegistrar = verificarPermissao(usuarioAtual.perfil, [
    'ADMINISTRADOR',
    'ORGANIZADOR',
    'ARBITRO',
  ]);

  const [modalCompId, setModalCompId] = useState<string | null>(null);
  const [ouroId, setOuroId] = useState('');
  const [prataId, setPrataId] = useState('');
  const [bronzeId, setBronzeId] = useState('');
  const [marcaOuro, setMarcaOuro] = useState('');
  const [marcaPrata, setMarcaPrata] = useState('');
  const [marcaBronze, setMarcaBronze] = useState('');
  const [novoRecorde, setNovoRecorde] = useState(false);
  const [observacoes, setObservacoes] = useState('');

  const abrirModalResultado = (compId: string) => {
    const inscritos = obterInscritosConfirmados(db.inscricoes, compId);
    const resExistente = db.resultados.find((r) => r.competicaoId === compId);

    setOuroId(resExistente?.atletaOuroId || inscritos[0]?.atletaId || '');
    setPrataId(resExistente?.atletaPrataId || inscritos[1]?.atletaId || '');
    setBronzeId(resExistente?.atletaBronzeId || inscritos[2]?.atletaId || '');
    setMarcaOuro(resExistente?.marcaOuro || '');
    setMarcaPrata(resExistente?.marcaPrata || '');
    setMarcaBronze(resExistente?.marcaBronze || '');
    setNovoRecorde(resExistente?.novoRecordeOlimpico || false);
    setObservacoes(resExistente?.observacoes || '');
    setModalCompId(compId);
  };

  const salvarPodio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalCompId) return;
    const res = registrarResultado({
      competicaoId: modalCompId,
      atletaOuroId: ouroId,
      atletaPrataId: prataId,
      atletaBronzeId: bronzeId,
      marcaOuro,
      marcaPrata,
      marcaBronze,
      novoRecordeOlimpico: novoRecorde,
      observacoes,
    });
    if (res.sucesso) {
      setModalCompId(null);
    }
  };

  const compModal = db.competicoes.find((c) => c.id === modalCompId);
  const inscritosModal = modalCompId
    ? obterInscritosConfirmados(db.inscricoes, modalCompId)
    : [];

  return (
    <div>
      {/* Lista de Competições com Resultados Oficiais ou Pendentes (US11 e US12) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
        {db.competicoes.map((comp) => {
          const mod = MODALIDADES_INFO[comp.modalidade];
          const local = db.locais.find((l) => l.id === comp.localId);
          const resultado = db.resultados.find((r) => r.competicaoId === comp.id);
          const jaIniciou = competicaoJaIniciou(comp);
          const inscritos = obterInscritosConfirmados(db.inscricoes, comp.id);

          const atletaOuro = resultado
            ? db.atletas.find((a) => a.id === resultado.atletaOuroId)
            : null;
          const atletaPrata = resultado
            ? db.atletas.find((a) => a.id === resultado.atletaPrataId)
            : null;
          const atletaBronze = resultado
            ? db.atletas.find((a) => a.id === resultado.atletaBronzeId)
            : null;

          const paisOuro = db.paises.find((p) => p.id === atletaOuro?.paisId);
          const paisPrata = db.paises.find((p) => p.id === atletaPrata?.paisId);
          const paisBronze = db.paises.find((p) => p.id === atletaBronze?.paisId);

          return (
            <div key={comp.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.25rem' }}>{mod.icone}</span>
                    <h4 style={{ fontSize: '1.03rem', fontWeight: 800 }}>{comp.titulo}</h4>
                    {resultado ? (
                      <span className="badge badge-finalizada">
                        <CheckCircle2 size={12} /> Resultado Oficial
                      </span>
                    ) : (
                      <span className="badge badge-andamento">
                        <Clock size={12} /> Pendente
                      </span>
                    )}
                    {resultado?.novoRecordeOlimpico && (
                      <span className="badge badge-recorde">🔥 Recorde Olímpico (OR)</span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    📅 {formatarDataBR(comp.data)} às {comp.horario} • 📍 {local?.nome} •{' '}
                    {inscritos.length} atletas inscritos
                  </div>
                </div>

                {podeRegistrar && (
                  <button
                    className={`btn btn-sm ${resultado ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={!jaIniciou || inscritos.length < 3}
                    title={
                      !jaIniciou
                        ? 'Resultados só podem ser registrados após o início da competição (US11)'
                        : inscritos.length < 3
                        ? 'São necessários pelo menos 3 atletas inscritos para formar o pódio'
                        : 'Registrar ou revisar pódio oficial'
                    }
                    onClick={() => abrirModalResultado(comp.id)}
                  >
                    <Trophy size={14} />{' '}
                    {resultado ? 'Revisar Súmula' : 'Registrar Resultado Oficial'}
                  </button>
                )}
              </div>

              {/* Exibição do Pódio (US12) */}
              {resultado ? (
                <div className="podium-banner">
                  <div className="podium-step" style={{ borderColor: 'rgba(245,158,11,0.45)' }}>
                    <div style={{ fontSize: '1.35rem' }}>🥇 1º Lugar — Ouro</div>
                    <div style={{ fontWeight: 800, marginTop: 4 }}>
                      {paisOuro?.bandeira} {atletaOuro?.nome}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {paisOuro?.nome} • <strong>{resultado.marcaOuro}</strong>
                    </div>
                  </div>

                  <div className="podium-step">
                    <div style={{ fontSize: '1.35rem' }}>🥈 2º Lugar — Prata</div>
                    <div style={{ fontWeight: 800, marginTop: 4 }}>
                      {paisPrata?.bandeira} {atletaPrata?.nome}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {paisPrata?.nome} • <strong>{resultado.marcaPrata}</strong>
                    </div>
                  </div>

                  <div className="podium-step">
                    <div style={{ fontSize: '1.35rem' }}>🥉 3º Lugar — Bronze</div>
                    <div style={{ fontWeight: 800, marginTop: 4 }}>
                      {paisBronze?.bandeira} {atletaBronze?.nome}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {paisBronze?.nome} • <strong>{resultado.marcaBronze}</strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: 12,
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'var(--bg-surface-alt)',
                    fontSize: '0.83rem',
                    color: 'var(--text-muted)',
                  }}
                >
                  {jaIniciou
                    ? 'Aguardando homologação do pódio pelo Árbitro Oficial.'
                    : `Prova agendada para ${formatarDataBR(comp.data)} às ${comp.horario} — resultado pendente.`}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mural Histórico de Recordes Olímpicos */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Flame size={19} color="#ea580c" />
            Galeria de Recordes Olímpicos Homologados ({db.recordes.length})
          </div>
        </div>
        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Modalidade</th>
                <th>Prova</th>
                <th>Marca Oficial</th>
                <th>Recordista</th>
                <th>Data / Edição</th>
              </tr>
            </thead>
            <tbody>
              {db.recordes.map((rec) => {
                const pais = db.paises.find((p) => p.id === rec.paisId);
                const mod = MODALIDADES_INFO[rec.modalidade];
                return (
                  <tr key={rec.id}>
                    <td>
                      {mod.icone} <strong>{mod.nome}</strong>
                    </td>
                    <td>{rec.prova}</td>
                    <td>
                      <span className="badge badge-recorde">{rec.marca}</span>
                    </td>
                    <td>
                      {pais?.bandeira} <strong>{rec.atletaNome}</strong> ({pais?.codigoISO})
                    </td>
                    <td>
                      {formatarDataBR(rec.dataRecorde)} • {rec.edicao}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Registro de Resultado Oficial (US11) */}
      {modalCompId && compModal && (
        <div className="modal-backdrop" onClick={() => setModalCompId(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Súmula Oficial de Resultado (US11)</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {compModal.titulo}
                </div>
              </div>
              <button className="icon-btn" onClick={() => setModalCompId(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={salvarPodio}>
              <div className="form-grid">
                <div className="field">
                  <label>🥇 1º Lugar (Medalha de Ouro) *</label>
                  <select
                    className="select"
                    required
                    value={ouroId}
                    onChange={(e) => setOuroId(e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {inscritosModal.map((i) => {
                      const a = db.atletas.find((at) => at.id === i.atletaId);
                      const p = db.paises.find((pa) => pa.id === a?.paisId);
                      return (
                        <option key={i.id} value={i.atletaId}>
                          {p?.bandeira} {a?.nome} ({p?.codigoISO})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="field">
                  <label>Marca / Tempo / Nota (1º)</label>
                  <input
                    className="input"
                    placeholder={MODALIDADES_INFO[compModal.modalidade].unidadeMarca}
                    value={marcaOuro}
                    onChange={(e) => setMarcaOuro(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>🥈 2º Lugar (Medalha de Prata) *</label>
                  <select
                    className="select"
                    required
                    value={prataId}
                    onChange={(e) => setPrataId(e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {inscritosModal.map((i) => {
                      const a = db.atletas.find((at) => at.id === i.atletaId);
                      const p = db.paises.find((pa) => pa.id === a?.paisId);
                      return (
                        <option key={i.id} value={i.atletaId}>
                          {p?.bandeira} {a?.nome} ({p?.codigoISO})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="field">
                  <label>Marca / Tempo / Nota (2º)</label>
                  <input
                    className="input"
                    placeholder="Marca 2º colocado"
                    value={marcaPrata}
                    onChange={(e) => setMarcaPrata(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>🥉 3º Lugar (Medalha de Bronze) *</label>
                  <select
                    className="select"
                    required
                    value={bronzeId}
                    onChange={(e) => setBronzeId(e.target.value)}
                  >
                    <option value="">Selecione...</option>
                    {inscritosModal.map((i) => {
                      const a = db.atletas.find((at) => at.id === i.atletaId);
                      const p = db.paises.find((pa) => pa.id === a?.paisId);
                      return (
                        <option key={i.id} value={i.atletaId}>
                          {p?.bandeira} {a?.nome} ({p?.codigoISO})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="field">
                  <label>Marca / Tempo / Nota (3º)</label>
                  <input
                    className="input"
                    placeholder="Marca 3º colocado"
                    value={marcaBronze}
                    onChange={(e) => setMarcaBronze(e.target.value)}
                  />
                </div>

                <div className="field form-full">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={novoRecorde}
                      onChange={(e) => setNovoRecorde(e.target.checked)}
                    />
                    <span>🔥 Homologar marca do vencedor como Novo Recorde Olímpico (OR)</span>
                  </label>
                </div>

                <div className="field form-full">
                  <label>Observações da Arbitragem</label>
                  <input
                    className="input"
                    placeholder="Condições de pista, decisão por photo-finish, etc."
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalCompId(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Homologar Pódio & Computar Medalhas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
