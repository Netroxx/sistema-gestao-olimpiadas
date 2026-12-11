export type PerfilUsuario =
  | 'ADMINISTRADOR'
  | 'ORGANIZADOR'
  | 'DELEGACAO'
  | 'ARBITRO'
  | 'VISUALIZADOR';

export type Modalidade =
  | 'NATACAO'
  | 'ATLETISMO'
  | 'GINASTICA'
  | 'JUDO'
  | 'VOLEI'
  | 'FUTEBOL'
  | 'SKATE'
  | 'ESGRIMA'
  | 'CICLISMO'
  | 'TENIS_DE_MESA';

export type StatusCompeticao =
  | 'AGENDADA'
  | 'EM_ANDAMENTO'
  | 'FINALIZADA'
  | 'CANCELADA';

export type StatusLocal = 'ATIVO' | 'MANUTENCAO';

export type StatusInscricao = 'CONFIRMADA' | 'CANCELADA';

export type TipoMedalha = 'OURO' | 'PRATA' | 'BRONZE';

export interface ModalidadeInfo {
  id: Modalidade;
  nome: string;
  icone: string;
  idadeMinima: number;
  unidadeMarca: string;
  cor: string;
}

export interface Pais {
  id: string;
  codigoISO: string;
  nome: string;
  bandeira: string;
  continente: string;
}

export interface Local {
  id: string;
  nome: string;
  endereco: string;
  cidade: string;
  capacidade: number;
  status: StatusLocal;
  modalidadesSuportadas: Modalidade[];
}

export interface HistoricoAlteracaoCompeticao {
  id: string;
  dataHora: string;
  responsavel: string;
  descricao: string;
}

export interface Competicao {
  id: string;
  titulo: string;
  modalidade: Modalidade;
  categoria: 'Masculino' | 'Feminino' | 'Misto';
  data: string; // YYYY-MM-DD
  horario: string; // HH:mm
  duracaoMin: number;
  localId: string;
  vagasMaximas: number;
  status: StatusCompeticao;
  ehFinal: boolean;
  historicoAlteracoes: HistoricoAlteracaoCompeticao[];
}

export interface Atleta {
  id: string;
  codigoCredencial: string;
  nome: string;
  paisId: string;
  dataNascimento: string; // YYYY-MM-DD
  genero: 'Masculino' | 'Feminino';
  modalidades: Modalidade[];
  fotoIniciais?: string;
}

export interface InscricaoCompeticao {
  id: string;
  atletaId: string;
  competicaoId: string;
  paisRepresentadoId: string;
  modalidade: Modalidade;
  dataInscricao: string;
  status: StatusInscricao;
  registradoPor: string;
  canceladaEm?: string;
  motivoCancelamento?: string;
}

export interface Resultado {
  id: string;
  competicaoId: string;
  atletaOuroId: string;
  atletaPrataId: string;
  atletaBronzeId: string;
  marcaOuro: string;
  marcaPrata: string;
  marcaBronze: string;
  novoRecordeOlimpico: boolean;
  arbitroResponsavel: string;
  registradoEm: string;
  observacoes?: string;
}

export interface RecordeOlimpico {
  id: string;
  modalidade: Modalidade;
  prova: string;
  marca: string;
  atletaNome: string;
  paisId: string;
  dataRecorde: string;
  edicao: string;
  competicaoId?: string;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  paisDelegacaoId?: string; // caso seja representante de delegação
  tentativasFalhas: number;
  bloqueadoAte?: string | null; // ISO timestamp
  ativo: boolean;
}

export interface Notificacao {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: 'INFO' | 'ALERTA' | 'SUCESSO' | 'RECORDE';
  destinatarioAtletaId?: string;
  competicaoId?: string;
  lida: boolean;
  criadaEm: string;
}

export interface LogAuditoria {
  id: string;
  entidade:
    | 'COMPETICAO'
    | 'ATLETA'
    | 'INSCRICAO'
    | 'LOCAL'
    | 'RESULTADO'
    | 'AUTENTICACAO'
    | 'USUARIO'
    | 'SISTEMA';
  acao: string;
  detalhes: string;
  responsavel: string;
  perfilResponsavel: string;
  dataHora: string;
}

export interface LinhaQuadroMedalhas {
  posicao: number;
  pais: Pais;
  ouro: number;
  prata: number;
  bronze: number;
  total: number;
}

export interface SgoDatabase {
  paises: Pais[];
  locais: Local[];
  atletas: Atleta[];
  competicoes: Competicao[];
  inscricoes: InscricaoCompeticao[];
  resultados: Resultado[];
  recordes: RecordeOlimpico[];
  usuarios: Usuario[];
  notificacoes: Notificacao[];
  auditoria: LogAuditoria[];
}
