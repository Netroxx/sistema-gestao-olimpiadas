import React, { useState } from 'react';
import { Lock, Plus, RefreshCw, ShieldAlert, ShieldCheck, Unlock, UserCheck, X } from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { PERFIS_LABELS } from '../constants/modalidades';
import { PerfilUsuario } from '../types/domain';
import { formatarDataHoraBR } from '../services/sgoRules';

export const AuditoriaUsuariosView: React.FC = () => {
  const {
    db,
    usuarioAtual,
    trocarPerfilRapido,
    cadastrarUsuario,
    desbloquearUsuario,
    restaurarDadosDemonstracao,
  } = useSgo();

  const ehAdmin = usuarioAtual.perfil === 'ADMINISTRADOR';
  const [filtroEntidade, setFiltroEntidade] = useState('TODAS');

  // Modal Novo Usuário
  const [modalNovo, setModalNovo] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('123');
  const [perfil, setPerfil] = useState<PerfilUsuario>('ORGANIZADOR');
  const [paisDelegacaoId, setPaisDelegacaoId] = useState('BRA');

  const salvarUsuario = (e: React.FormEvent) => {
    e.preventDefault();
    const res = cadastrarUsuario({
      nome,
      email,
      senha,
      perfil,
      paisDelegacaoId: perfil === 'DELEGACAO' ? paisDelegacaoId : undefined,
    });
    if (res.sucesso) {
      setNome('');
      setEmail('');
      setModalNovo(false);
    }
  };

  const logsFiltrados = db.auditoria.filter((l) =>
    filtroEntidade === 'TODAS' ? true : l.entidade === filtroEntidade
  );

  return (
    <div>
      {/* Gestão de Contas, Perfis RBAC e Bloqueio após 3 falhas (US15) */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div className="card-title">
            <ShieldCheck size={19} color="#0284c7" />
            Usuários, Perfis de Permissão (RBAC) & Segurança (US15)
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={restaurarDadosDemonstracao}
              title="Restaura os dados originais de fábrica"
            >
              <RefreshCw size={14} /> Restaurar Dados Demo
            </button>
            {ehAdmin && (
              <button className="btn btn-primary btn-sm" onClick={() => setModalNovo(true)}>
                <Plus size={14} /> Novo Usuário
              </button>
            )}
          </div>
        </div>

        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail (Login)</th>
                <th>Perfil de Acesso</th>
                <th>Status de Segurança</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {db.usuarios.map((u) => {
                const infoPerfil = PERFIS_LABELS[u.perfil];
                const bloqueado =
                  u.bloqueadoAte && new Date(u.bloqueadoAte).getTime() > Date.now();
                const ativoAgora = u.id === usuarioAtual.id;

                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.nome}</strong>
                      {u.paisDelegacaoId && (
                        <span style={{ marginLeft: 6, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          (Delegação {u.paisDelegacaoId})
                        </span>
                      )}
                    </td>
                    <td>
                      <code>{u.email}</code>
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: `${infoPerfil.cor}18`,
                          color: infoPerfil.cor,
                        }}
                      >
                        {infoPerfil.nome}
                      </span>
                    </td>
                    <td>
                      {bloqueado ? (
                        <span className="badge badge-cancelada">
                          <Lock size={12} /> Bloqueado (3 falhas)
                        </span>
                      ) : (
                        <span className="badge badge-finalizada">
                          Ativo ({u.tentativasFalhas}/3 falhas)
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {ehAdmin && (bloqueado || u.tentativasFalhas > 0) && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => desbloquearUsuario(u.id)}
                          >
                            <Unlock size={13} /> Desbloquear
                          </button>
                        )}
                        <button
                          className={`btn btn-sm ${ativoAgora ? 'btn-success' : 'btn-secondary'}`}
                          disabled={Boolean(ativoAgora || bloqueado)}
                          onClick={() => trocarPerfilRapido(u.id)}
                        >
                          <UserCheck size={13} />{' '}
                          {ativoAgora ? 'Sessão Ativa' : 'Simular Perfil'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trilha de Auditoria Completa */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <ShieldAlert size={19} color="#7c3aed" />
            Trilha de Auditoria e Rastreabilidade ({logsFiltrados.length} registros)
          </div>
          <select
            className="select"
            style={{ width: 220 }}
            value={filtroEntidade}
            onChange={(e) => setFiltroEntidade(e.target.value)}
          >
            <option value="TODAS">Todos os módulos</option>
            <option value="COMPETICAO">Competições</option>
            <option value="INSCRICAO">Inscrições</option>
            <option value="ATLETA">Atletas</option>
            <option value="LOCAL">Locais</option>
            <option value="RESULTADO">Resultados</option>
            <option value="AUTENTICACAO">Autenticação</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="sgo-table">
            <thead>
              <tr>
                <th>Data / Hora</th>
                <th>Módulo</th>
                <th>Ação</th>
                <th>Detalhes da Operação</th>
                <th>Responsável</th>
              </tr>
            </thead>
            <tbody>
              {logsFiltrados.map((log) => (
                <tr key={log.id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                    {formatarDataHoraBR(log.dataHora)}
                  </td>
                  <td>
                    <span className="badge badge-agendada">{log.entidade}</span>
                  </td>
                  <td style={{ fontWeight: 700, fontSize: '0.8rem' }}>{log.acao}</td>
                  <td style={{ fontSize: '0.84rem' }}>{log.detalhes}</td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <strong>{log.responsavel}</strong> ({log.perfilResponsavel})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Cadastrar Novo Usuário */}
      {modalNovo && (
        <div className="modal-backdrop" onClick={() => setModalNovo(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cadastrar Usuário do Sistema (US15)</h3>
              <button className="icon-btn" onClick={() => setModalNovo(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={salvarUsuario}>
              <div className="form-grid">
                <div className="field form-full">
                  <label>Nome Completo *</label>
                  <input
                    className="input"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>E-mail *</label>
                  <input
                    type="email"
                    className="input"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Senha Inicial *</label>
                  <input
                    type="password"
                    className="input"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                  />
                </div>
                <div className="field form-full">
                  <label>Perfil de Permissão *</label>
                  <select
                    className="select"
                    value={perfil}
                    onChange={(e) => setPerfil(e.target.value as PerfilUsuario)}
                  >
                    {(Object.keys(PERFIS_LABELS) as PerfilUsuario[]).map((p) => (
                      <option key={p} value={p}>
                        {PERFIS_LABELS[p].nome} — {PERFIS_LABELS[p].descricao}
                      </option>
                    ))}
                  </select>
                </div>
                {perfil === 'DELEGACAO' && (
                  <div className="field form-full">
                    <label>Delegação Vinculada</label>
                    <select
                      className="select"
                      value={paisDelegacaoId}
                      onChange={(e) => setPaisDelegacaoId(e.target.value)}
                    >
                      {db.paises.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.bandeira} {p.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalNovo(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Criar Conta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
