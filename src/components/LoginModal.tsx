import React, { useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { PERFIS_LABELS } from '../constants/modalidades';

interface LoginModalProps {
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onClose }) => {
  const { db, login } = useSgo();
  const [email, setEmail] = useState('admin@sgo.olimpiadas.org');
  const [senha, setSenha] = useState('123');
  const [erroLocal, setErroLocal] = useState('');

  const autenticar = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(email, senha);
    if (res.sucesso) {
      onClose();
    } else {
      setErroLocal(res.mensagem);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={20} color="#0284c7" />
            <h3>Autenticação no SGO (US15)</h3>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={autenticar}>
          <div className="field" style={{ marginBottom: 12 }}>
            <label>E-mail Corporativo *</label>
            <input
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErroLocal('');
              }}
            />
          </div>

          <div className="field" style={{ marginBottom: 14 }}>
            <label>Senha * (Padrão demo: 123 — 3 erros bloqueiam temporariamente a conta)</label>
            <input
              type="password"
              className="input"
              required
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                setErroLocal('');
              }}
            />
          </div>

          {erroLocal && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(238,51,78,0.12)',
                color: '#e11d48',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {erroLocal}
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            <ShieldCheck size={16} /> Entrar no Sistema
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            CONTAS DE DEMONSTRAÇÃO (Clique para preencher — Senha: 123):
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {db.usuarios.map((u) => (
              <button
                key={u.id}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: 'space-between' }}
                onClick={() => {
                  setEmail(u.email);
                  setSenha('123');
                  setErroLocal('');
                }}
              >
                <span>{u.nome}</span>
                <span style={{ color: PERFIS_LABELS[u.perfil].cor, fontWeight: 700 }}>
                  {PERFIS_LABELS[u.perfil].nome}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
