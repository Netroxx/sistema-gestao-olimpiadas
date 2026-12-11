import React, { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Medal, RotateCcw } from 'lucide-react';
import { useSgo } from '../context/SgoContext';
import { LISTA_MODALIDADES, MODALIDADES_INFO } from '../constants/modalidades';
import { Modalidade } from '../types/domain';
import {
  calcularQuadroMedalhas,
  exportarMedalhasCSV,
  exportarMedalhasPDF,
  formatarDataBR,
} from '../services/sgoRules';

export const QuadroMedalhasView: React.FC = () => {
  const { db } = useSgo();

  // Filtros US14
  const [modalidade, setModalidade] = useState<Modalidade | 'TODAS'>('TODAS');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [mostrarSemMedalhas, setMostrarSemMedalhas] = useState(false);

  const quadro = useMemo(() => {
    return calcularQuadroMedalhas(db.paises, db.atletas, db.competicoes, db.resultados, {
      modalidade,
      dataInicio: dataInicio || undefined,
      dataFim: dataFim || undefined,
      apenasComMedalhas: !mostrarSemMedalhas,
    });
  }, [db.paises, db.atletas, db.competicoes, db.resultados, modalidade, dataInicio, dataFim, mostrarSemMedalhas]);

  const maxTotal = Math.max(1, ...quadro.map((l) => l.total));

  const subtituloFiltro = [
    modalidade === 'TODAS' ? 'Visão Geral' : MODALIDADES_INFO[modalidade].nome,
    dataInicio ? `De ${formatarDataBR(dataInicio)}` : '',
    dataFim ? `Até ${formatarDataBR(dataFim)}` : '',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div>
      {/* Filtros em Tempo Real + Exportação PDF/CSV (US13 e US14) */}
      <div className="filter-bar">
        <div className="field">
          <label>Filtrar por Modalidade (US14)</label>
          <select
            className="select"
            value={modalidade}
            onChange={(e) => setModalidade(e.target.value as Modalidade | 'TODAS')}
          >
            <option value="TODAS">Todas as modalidades olímpicas</option>
            {LISTA_MODALIDADES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.icone} {m.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ maxWidth: 180 }}>
          <label>Período — Início</label>
          <input
            type="date"
            className="input"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
          />
        </div>

        <div className="field" style={{ maxWidth: 180 }}>
          <label>Período — Fim</label>
          <input
            type="date"
            className="input"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
          />
        </div>

        <div className="field" style={{ maxWidth: 210 }}>
          <label>Exibição</label>
          <select
            className="select"
            value={mostrarSemMedalhas ? 'TODOS' : 'MEDALHISTAS'}
            onChange={(e) => setMostrarSemMedalhas(e.target.value === 'TODOS')}
          >
            <option value="MEDALHISTAS">Apenas países com medalhas</option>
            <option value="TODOS">Todas as delegações ({db.paises.length})</option>
          </select>
        </div>

        {(modalidade !== 'TODAS' || dataInicio || dataFim || mostrarSemMedalhas) && (
          <button
            className="btn btn-secondary"
            onClick={() => {
              setModalidade('TODAS');
              setDataInicio('');
              setDataFim('');
              setMostrarSemMedalhas(false);
            }}
          >
            <RotateCcw size={15} /> Limpar Filtros
          </button>
        )}

        <button
          className="btn btn-secondary"
          onClick={() => exportarMedalhasCSV(quadro, subtituloFiltro)}
        >
          <FileSpreadsheet size={16} /> Exportar Planilha (CSV)
        </button>

        <button
          className="btn btn-primary"
          onClick={() => exportarMedalhasPDF(quadro, subtituloFiltro)}
        >
          <Download size={16} /> Exportar PDF Oficial
        </button>
      </div>

      <div className="grid-2">
        {/* Tabela Oficial Ordenada Ouro -> Prata -> Bronze (US13) */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Medal size={19} color="#d97706" />
              Ranking Oficial de Delegações — {subtituloFiltro}
            </div>
          </div>

          {quadro.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '16px 0' }}>
              Nenhuma medalha encontrada para os filtros selecionados.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="sgo-table">
                <thead>
                  <tr>
                    <th style={{ width: 65 }}>Pos.</th>
                    <th>País / Delegação</th>
                    <th style={{ textAlign: 'center' }}>🥇 Ouro</th>
                    <th style={{ textAlign: 'center' }}>🥈 Prata</th>
                    <th style={{ textAlign: 'center' }}>🥉 Bronze</th>
                    <th style={{ textAlign: 'center' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {quadro.map((linha) => (
                    <tr key={linha.pais.id}>
                      <td style={{ fontWeight: 800 }}>{linha.posicao}º</td>
                      <td>
                        <span style={{ fontSize: '1.2rem', marginRight: 8 }}>
                          {linha.pais.bandeira}
                        </span>
                        <strong>{linha.pais.nome}</strong>{' '}
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          ({linha.pais.codigoISO} • {linha.pais.continente})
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
                      <td style={{ textAlign: 'center', fontWeight: 800, fontSize: '0.95rem' }}>
                        {linha.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Gráfico Comparativo de Desempenho por País */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <BarChart3 size={19} color="#0284c7" />
              Gráfico de Desempenho por Delegação
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            Proporção visual de Ouro, Prata e Bronze acumulados no recorte atual.
          </p>

          {quadro.filter((q) => q.total > 0).length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Sem dados para plotar no período filtrado.
            </p>
          ) : (
            <div>
              {quadro
                .filter((q) => q.total > 0)
                .map((linha) => {
                  const pctOuro = (linha.ouro / maxTotal) * 100;
                  const pctPrata = (linha.prata / maxTotal) * 100;
                  const pctBronze = (linha.bronze / maxTotal) * 100;
                  return (
                    <div key={linha.pais.id} className="bar-chart-row">
                      <div style={{ width: 120, fontSize: '0.84rem', fontWeight: 700 }}>
                        {linha.pais.bandeira} {linha.pais.codigoISO}
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-seg-gold"
                          style={{ width: `${pctOuro}%` }}
                          title={`Ouro: ${linha.ouro}`}
                        />
                        <div
                          className="bar-seg-silver"
                          style={{ width: `${pctPrata}%` }}
                          title={`Prata: ${linha.prata}`}
                        />
                        <div
                          className="bar-seg-bronze"
                          style={{ width: `${pctBronze}%` }}
                          title={`Bronze: ${linha.bronze}`}
                        />
                      </div>
                      <div style={{ width: 32, textAlign: 'right', fontWeight: 800, fontSize: '0.85rem' }}>
                        {linha.total}
                      </div>
                    </div>
                  );
                })}

              <div
                style={{
                  display: 'flex',
                  gap: 16,
                  marginTop: 18,
                  fontSize: '0.76rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <span>🟨 Ouro</span>
                <span>⬜ Prata</span>
                <span>🟧 Bronze</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
