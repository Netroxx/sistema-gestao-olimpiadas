import {
  Atleta,
  Competicao,
  InscricaoCompeticao,
  LinhaQuadroMedalhas,
  Local,
  Modalidade,
  Pais,
  Resultado,
} from '../types/domain';
import { MODALIDADES_INFO } from '../constants/modalidades';

/**
 * Converte data (YYYY-MM-DD) + horário (HH:mm) em minutos absolutos ou objeto Date
 */
export function combinarDataHora(data: string, horario: string): Date {
  return new Date(`${data}T${horario}:00`);
}

/**
 * Verifica se a competição já iniciou ou já passou em relação ao momento atual.
 */
export function competicaoJaIniciou(comp: Competicao, agora = new Date()): boolean {
  if (comp.status === 'FINALIZADA' || comp.status === 'EM_ANDAMENTO') return true;
  const inicio = combinarDataHora(comp.data, comp.horario);
  return inicio.getTime() <= agora.getTime();
}

/**
 * Verifica conflito de horário no mesmo local considerando a duração da competição.
 * Retorna a competição conflitante, se existir.
 */
export function verificarConflitoHorarioLocal(
  competicoes: Competicao[],
  localId: string,
  data: string,
  horario: string,
  duracaoMin = 90,
  ignorarCompeticaoId?: string
): Competicao | null {
  const [h, m] = horario.split(':').map(Number);
  const inicioNovo = h * 60 + m;
  const fimNovo = inicioNovo + duracaoMin;

  for (const comp of competicoes) {
    if (comp.id === ignorarCompeticaoId) continue;
    if (comp.status === 'CANCELADA') continue;
    if (comp.localId !== localId || comp.data !== data) continue;

    const [ch, cm] = comp.horario.split(':').map(Number);
    const inicioExistente = ch * 60 + cm;
    const fimExistente = inicioExistente + (comp.duracaoMin || 90);

    // Sobreposição de intervalos [inicioNovo, fimNovo) e [inicioExistente, fimExistente)
    if (inicioNovo < fimExistente && fimNovo > inicioExistente) {
      return comp;
    }
  }

  return null;
}

/**
 * Calcula a idade de um atleta com base na data de nascimento.
 */
export function calcularIdade(dataNascimento: string, referencia = new Date()): number {
  const nasc = new Date(`${dataNascimento}T00:00:00`);
  let idade = referencia.getFullYear() - nasc.getFullYear();
  const mesDiff = referencia.getMonth() - nasc.getMonth();
  if (mesDiff < 0 || (mesDiff === 0 && referencia.getDate() < nasc.getDate())) {
    idade--;
  }
  return idade;
}

/**
 * Valida idade mínima do atleta para uma ou mais modalidades (US06).
 */
export function validarIdadeMinimaModalidades(
  dataNascimento: string,
  modalidades: Modalidade[]
): { valido: boolean; mensagem?: string } {
  const idade = calcularIdade(dataNascimento);
  for (const mod of modalidades) {
    const info = MODALIDADES_INFO[mod];
    if (idade < info.idadeMinima) {
      return {
        valido: false,
        mensagem: `Idade insuficiente (${idade} anos) para ${info.nome}. Idade mínima exigida: ${info.idadeMinima} anos.`,
      };
    }
  }
  return { valido: true };
}

/**
 * Gera o Quadro de Medalhas ordenado por Ouro -> Prata -> Bronze -> Nome (US13 e US14).
 */
export function calcularQuadroMedalhas(
  paises: Pais[],
  atletas: Atleta[],
  competicoes: Competicao[],
  resultados: Resultado[],
  filtros?: {
    modalidade?: Modalidade | 'TODAS';
    dataInicio?: string;
    dataFim?: string;
    apenasComMedalhas?: boolean;
  }
): LinhaQuadroMedalhas[] {
  const mapaContagem = new Map<string, { ouro: number; prata: number; bronze: number }>();

  paises.forEach((p) => {
    mapaContagem.set(p.id, { ouro: 0, prata: 0, bronze: 0 });
  });

  const mapaAtleta = new Map<string, Atleta>(atletas.map((a) => [a.id, a]));
  const mapaComp = new Map<string, Competicao>(competicoes.map((c) => [c.id, c]));

  for (const res of resultados) {
    const comp = mapaComp.get(res.competicaoId);
    if (!comp) continue;

    if (filtros?.modalidade && filtros.modalidade !== 'TODAS') {
      if (comp.modalidade !== filtros.modalidade) continue;
    }

    if (filtros?.dataInicio && comp.data < filtros.dataInicio) continue;
    if (filtros?.dataFim && comp.data > filtros.dataFim) continue;

    const ouroAtleta = mapaAtleta.get(res.atletaOuroId);
    const prataAtleta = mapaAtleta.get(res.atletaPrataId);
    const bronzeAtleta = mapaAtleta.get(res.atletaBronzeId);

    if (ouroAtleta) {
      const item = mapaContagem.get(ouroAtleta.paisId);
      if (item) item.ouro += 1;
    }
    if (prataAtleta) {
      const item = mapaContagem.get(prataAtleta.paisId);
      if (item) item.prata += 1;
    }
    if (bronzeAtleta) {
      const item = mapaContagem.get(bronzeAtleta.paisId);
      if (item) item.bronze += 1;
    }
  }

  const linhas = paises
    .map((pais) => {
      const c = mapaContagem.get(pais.id) || { ouro: 0, prata: 0, bronze: 0 };
      return {
        posicao: 0,
        pais,
        ouro: c.ouro,
        prata: c.prata,
        bronze: c.bronze,
        total: c.ouro + c.prata + c.bronze,
      };
    })
    .filter((linha) => (filtros?.apenasComMedalhas ? linha.total > 0 : true))
    .sort((a, b) => {
      if (b.ouro !== a.ouro) return b.ouro - a.ouro;
      if (b.prata !== a.prata) return b.prata - a.prata;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      return a.pais.nome.localeCompare(b.pais.nome);
    });

  return linhas.map((l, idx) => ({ ...l, posicao: idx + 1 }));
}

/**
 * Formata data YYYY-MM-DD para DD/MM/YYYY
 */
export function formatarDataBR(dataISO: string): string {
  if (!dataISO) return '-';
  const partes = dataISO.split('-');
  if (partes.length !== 3) return dataISO;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

/**
 * Formata data/hora ISO para DD/MM/YYYY às HH:mm
 */
export function formatarDataHoraBR(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Retorna inscritos confirmados em uma competição
 */
export function obterInscritosConfirmados(
  inscricoes: InscricaoCompeticao[],
  competicaoId: string
): InscricaoCompeticao[] {
  return inscricoes.filter(
    (i) => i.competicaoId === competicaoId && i.status === 'CONFIRMADA'
  );
}

/**
 * Verifica se o usuário tem permissão para determinada ação conforme US15
 */
export function verificarPermissao(
  perfil: string | undefined,
  perfisPermitidos: string[]
): boolean {
  if (!perfil) return false;
  return perfisPermitidos.includes(perfil);
}

/**
 * Exporta Quadro de Medalhas como CSV (planilha compatível com Excel) — US13
 */
export function exportarMedalhasCSV(linhas: LinhaQuadroMedalhas[], tituloFiltro: string): void {
  const cabecalho = 'Posicao;Codigo;Pais;Continente;Ouro;Prata;Bronze;Total\n';
  const corpo = linhas
    .map(
      (l) =>
        `${l.posicao};${l.pais.codigoISO};"${l.pais.nome}";"${l.pais.continente}";${l.ouro};${l.prata};${l.bronze};${l.total}`
    )
    .join('\n');

  const bom = '\uFEFF';
  const blob = new Blob([bom + cabecalho + corpo], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `quadro-medalhas-sgo-${tituloFiltro.toLowerCase().replace(/\s+/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Gera visualização de impressão / PDF oficial do Quadro de Medalhas — US13
 */
export function exportarMedalhasPDF(linhas: LinhaQuadroMedalhas[], subtituloFiltro: string): void {
  const janela = window.open('', '_blank', 'width=960,height=720');
  if (!janela) return;

  const totalOuro = linhas.reduce((acc, l) => acc + l.ouro, 0);
  const totalPrata = linhas.reduce((acc, l) => acc + l.prata, 0);
  const totalBronze = linhas.reduce((acc, l) => acc + l.bronze, 0);

  const linhasHtml = linhas
    .map(
      (l) => `
      <tr>
        <td style="text-align:center;font-weight:700;">${l.posicao}º</td>
        <td><strong>${l.pais.bandeira} ${l.pais.nome}</strong> <span style="color:#64748b;font-size:12px;">(${l.pais.codigoISO})</span></td>
        <td style="text-align:center;font-weight:700;color:#b45309;">${l.ouro}</td>
        <td style="text-align:center;font-weight:700;color:#475569;">${l.prata}</td>
        <td style="text-align:center;font-weight:700;color:#9a3412;">${l.bronze}</td>
        <td style="text-align:center;font-weight:800;">${l.total}</td>
      </tr>`
    )
    .join('');

  janela.document.write(`
    <!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Relatório Oficial — Quadro de Medalhas SGO</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 32px; color: #0f172a; }
          .header { border-bottom: 3px solid #0284c7; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
          h1 { margin: 0; font-size: 24px; color: #0f172a; }
          .subtitle { color: #475569; margin-top: 4px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th { background: #f1f5f9; color: #334155; padding: 10px 12px; text-align: left; font-size: 13px; border-bottom: 2px solid #cbd5e1; }
          td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
          tfoot td { background: #f8fafc; font-weight: bold; border-top: 2px solid #94a3b8; }
          .footer { margin-top: 28px; font-size: 12px; color: #64748b; text-align: right; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>🏅 Sistema de Gestão das Olimpíadas (SGO)</h1>
            <div class="subtitle">Relatório Oficial do Quadro de Medalhas — ${subtituloFiltro}</div>
          </div>
          <div style="font-size:12px;color:#64748b;">Emitido em ${new Date().toLocaleString('pt-BR')}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width:70px;text-align:center;">Pos.</th>
              <th>Delegação / País</th>
              <th style="width:90px;text-align:center;">🥇 Ouro</th>
              <th style="width:90px;text-align:center;">🥈 Prata</th>
              <th style="width:90px;text-align:center;">🥉 Bronze</th>
              <th style="width:90px;text-align:center;">Total</th>
            </tr>
          </thead>
          <tbody>${linhasHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="2">Total de Medalhas Distribuídas</td>
              <td style="text-align:center;">${totalOuro}</td>
              <td style="text-align:center;">${totalPrata}</td>
              <td style="text-align:center;">${totalBronze}</td>
              <td style="text-align:center;">${totalOuro + totalPrata + totalBronze}</td>
            </tr>
          </tfoot>
        </table>
        <div class="footer">Documento oficial gerado pelo SGO — PUC Minas • Engenharia de Software</div>
        <script>
          window.onload = () => { window.print(); };
        </script>
      </body>
    </html>
  `);
  janela.document.close();
}

export function obterStatusDisponibilidadeHorarios(
  local: Local,
  competicoes: Competicao[],
  data: string
): Array<{ horario: string; ocupado: boolean; competicao?: Competicao }> {
  const faixas = [
    '08:00',
    '10:00',
    '12:00',
    '14:00',
    '16:00',
    '18:00',
    '20:00',
    '22:00',
  ];

  return faixas.map((faixa) => {
    if (local.status === 'MANUTENCAO') {
      return { horario: faixa, ocupado: true };
    }
    const conflito = verificarConflitoHorarioLocal(competicoes, local.id, data, faixa, 90);
    return {
      horario: faixa,
      ocupado: Boolean(conflito),
      competicao: conflito || undefined,
    };
  });
}
