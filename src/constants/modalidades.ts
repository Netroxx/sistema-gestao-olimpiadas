import { Modalidade, ModalidadeInfo, PerfilUsuario } from '../types/domain';

export const MODALIDADES_INFO: Record<Modalidade, ModalidadeInfo> = {
  NATACAO: {
    id: 'NATACAO',
    nome: 'Natação',
    icone: '🏊',
    idadeMinima: 14,
    unidadeMarca: 'Tempo (ex: 46.80s)',
    cor: '#0284c7',
  },
  ATLETISMO: {
    id: 'ATLETISMO',
    nome: 'Atletismo',
    icone: '🏃',
    idadeMinima: 16,
    unidadeMarca: 'Tempo/Distância (ex: 9.79s)',
    cor: '#ea580c',
  },
  GINASTICA: {
    id: 'GINASTICA',
    nome: 'Ginástica Artística',
    icone: '🤸',
    idadeMinima: 16,
    unidadeMarca: 'Nota (ex: 15.100 pts)',
    cor: '#db2777',
  },
  JUDO: {
    id: 'JUDO',
    nome: 'Judô',
    icone: '🥋',
    idadeMinima: 15,
    unidadeMarca: 'Pontuação (ex: Ippon 10-0)',
    cor: '#4f46e5',
  },
  VOLEI: {
    id: 'VOLEI',
    nome: 'Vôlei de Quadra/Praia',
    icone: '🏐',
    idadeMinima: 16,
    unidadeMarca: 'Sets (ex: 3x1 / 2x0)',
    cor: '#d97706',
  },
  FUTEBOL: {
    id: 'FUTEBOL',
    nome: 'Futebol',
    icone: '⚽',
    idadeMinima: 16,
    unidadeMarca: 'Placar (ex: 2x1)',
    cor: '#16a34a',
  },
  SKATE: {
    id: 'SKATE',
    nome: 'Skateboarding',
    icone: '🛹',
    idadeMinima: 12,
    unidadeMarca: 'Nota (ex: 93.84 pts)',
    cor: '#7c3aed',
  },
  ESGRIMA: {
    id: 'ESGRIMA',
    nome: 'Esgrima',
    icone: '🤺',
    idadeMinima: 15,
    unidadeMarca: 'Toques (ex: 15-12)',
    cor: '#475569',
  },
  CICLISMO: {
    id: 'CICLISMO',
    nome: 'Ciclismo',
    icone: '🚴',
    idadeMinima: 17,
    unidadeMarca: 'Tempo (ex: 1h58m12s)',
    cor: '#0d9488',
  },
  TENIS_DE_MESA: {
    id: 'TENIS_DE_MESA',
    nome: 'Tênis de Mesa',
    icone: '🏓',
    idadeMinima: 13,
    unidadeMarca: 'Sets (ex: 4x2)',
    cor: '#e11d48',
  },
};

export const LISTA_MODALIDADES = Object.values(MODALIDADES_INFO);

export const PERFIS_LABELS: Record<
  PerfilUsuario,
  { nome: string; descricao: string; cor: string }
> = {
  ADMINISTRADOR: {
    nome: 'Administrador',
    descricao: 'Acesso total: atletas, locais, usuários, auditoria e competições',
    cor: '#dc2626',
  },
  ORGANIZADOR: {
    nome: 'Organizador',
    descricao: 'Gerencia competições, alocação de locais, inscrições e relatórios',
    cor: '#0284c7',
  },
  DELEGACAO: {
    nome: 'Delegação',
    descricao: 'Inscreve e gerencia atletas em competições oficiais',
    cor: '#16a34a',
  },
  ARBITRO: {
    nome: 'Árbitro Oficial',
    descricao: 'Registra resultados oficiais, marcas e homologa recordes olímpicos',
    cor: '#7c3aed',
  },
  VISUALIZADOR: {
    nome: 'Visualizador / Público',
    descricao: 'Consulta calendário, atletas, disponibilidade, resultados e medalhas',
    cor: '#64748b',
  },
};
