import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Atleta,
  Competicao,
  InscricaoCompeticao,
  Local,
  LogAuditoria,
  Modalidade,
  Notificacao,
  PerfilUsuario,
  RecordeOlimpico,
  Resultado,
  SgoDatabase,
  StatusCompeticao,
  StatusLocal,
  Usuario,
} from '../types/domain';
import { SEED_DATABASE } from '../data/seedData';
import {
  competicaoJaIniciou,
  formatarDataBR,
  obterInscritosConfirmados,
  validarIdadeMinimaModalidades,
  verificarConflitoHorarioLocal,
} from '../services/sgoRules';
import { MODALIDADES_INFO } from '../constants/modalidades';

const STORAGE_KEY = 'sgo_database_v2';
const SESSION_USER_KEY = 'sgo_active_user_id_v2';

export interface FeedbackOperacao {
  sucesso: boolean;
  mensagem: string;
}

export interface ToastMessage {
  id: string;
  tipo: 'sucesso' | 'erro' | 'alerta' | 'info';
  texto: string;
}

interface SgoContextValue {
  db: SgoDatabase;
  usuarioAtual: Usuario;
  toasts: ToastMessage[];
  adicionarToast: (tipo: ToastMessage['tipo'], texto: string) => void;
  removerToast: (id: string) => void;

  // Autenticação & Usuários (US15)
  login: (email: string, senha: string) => FeedbackOperacao;
  trocarPerfilRapido: (usuarioId: string) => void;
  cadastrarUsuario: (dados: {
    nome: string;
    email: string;
    senha: string;
    perfil: PerfilUsuario;
    paisDelegacaoId?: string;
  }) => FeedbackOperacao;
  desbloquearUsuario: (usuarioId: string) => FeedbackOperacao;

  // Competições (US01, US02, US03, US08)
  cadastrarCompeticao: (dados: {
    titulo: string;
    modalidade: Modalidade;
    categoria: 'Masculino' | 'Feminino' | 'Misto';
    data: string;
    horario: string;
    duracaoMin: number;
    localId: string;
    vagasMaximas: number;
    ehFinal: boolean;
  }) => FeedbackOperacao;
  editarCompeticao: (
    competicaoId: string,
    dados: {
      titulo: string;
      data: string;
      horario: string;
      duracaoMin: number;
      localId: string;
      vagasMaximas: number;
      status?: StatusCompeticao;
    }
  ) => FeedbackOperacao;
  alocarLocalCompeticao: (competicaoId: string, novoLocalId: string) => FeedbackOperacao;

  // Atletas & Inscrições (US04, US05, US06, US07)
  cadastrarAtleta: (dados: {
    nome: string;
    paisId: string;
    dataNascimento: string;
    genero: 'Masculino' | 'Feminino';
    modalidades: Modalidade[];
  }) => FeedbackOperacao;
  inscreverAtleta: (atletaId: string, competicaoId: string) => FeedbackOperacao;
  cancelarInscricao: (inscricaoId: string, motivo?: string) => FeedbackOperacao;

  // Locais (US09, US10)
  cadastrarLocal: (dados: {
    nome: string;
    endereco: string;
    cidade: string;
    capacidade: number;
    modalidadesSuportadas: Modalidade[];
  }) => FeedbackOperacao;
  alternarStatusLocal: (localId: string) => FeedbackOperacao;

  // Resultados & Recordes (US11, US12)
  registrarResultado: (dados: {
    competicaoId: string;
    atletaOuroId: string;
    atletaPrataId: string;
    atletaBronzeId: string;
    marcaOuro: string;
    marcaPrata: string;
    marcaBronze: string;
    novoRecordeOlimpico: boolean;
    observacoes?: string;
  }) => FeedbackOperacao;

  // Notificações & Sistema
  marcarNotificacoesLidas: () => void;
  restaurarDadosDemonstracao: () => void;
}

const SgoContext = createContext<SgoContextValue | undefined>(undefined);

function gerarId(prefixo: string): string {
  return `${prefixo}-${Math.random().toString(36).substring(2, 7).toUpperCase()}-${Date.now()
    .toString()
    .slice(-4)}`;
}

export const SgoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<SgoDatabase>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) {
        return JSON.parse(salvo) as SgoDatabase;
      }
    } catch {
      // fallback para seed
    }
    return SEED_DATABASE;
  });

  const [usuarioAtualId, setUsuarioAtualId] = useState<string>(() => {
    return localStorage.getItem(SESSION_USER_KEY) || 'USR-01';
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignora erro de quota
    }
  }, [db]);

  useEffect(() => {
    localStorage.setItem(SESSION_USER_KEY, usuarioAtualId);
  }, [usuarioAtualId]);

  const usuarioAtual =
    db.usuarios.find((u) => u.id === usuarioAtualId) || db.usuarios[0];

  const adicionarToast = (tipo: ToastMessage['tipo'], texto: string) => {
    const id = gerarId('TST');
    setToasts((prev) => [...prev, { id, tipo, texto }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removerToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const criarLog = (
    entidade: LogAuditoria['entidade'],
    acao: string,
    detalhes: string,
    autor?: Usuario
  ): LogAuditoria => {
    const resp = autor || usuarioAtual;
    return {
      id: gerarId('LOG'),
      entidade,
      acao,
      detalhes,
      responsavel: resp.nome,
      perfilResponsavel: resp.perfil,
      dataHora: new Date().toISOString(),
    };
  };

  // ==================== AUTENTICAÇÃO (US15) ====================
  const login = (email: string, senha: string): FeedbackOperacao => {
    const emailNorm = email.trim().toLowerCase();
    const user = db.usuarios.find((u) => u.email.toLowerCase() === emailNorm);

    if (!user) {
      adicionarToast('erro', 'Credenciais inválidas: e-mail não encontrado.');
      return { sucesso: false, mensagem: 'Usuário não encontrado com este e-mail.' };
    }

    if (!user.ativo) {
      return { sucesso: false, mensagem: 'Esta conta está desativada pelo administrador.' };
    }

    // Verifica bloqueio temporário
    if (user.bloqueadoAte) {
      const fimBloqueio = new Date(user.bloqueadoAte);
      if (fimBloqueio.getTime() > Date.now()) {
        const segRestantes = Math.ceil((fimBloqueio.getTime() - Date.now()) / 1000);
        const msg = `Conta bloqueada temporariamente após 3 tentativas inválidas. Tente novamente em ${segRestantes}s ou solicite desbloqueio a um Administrador.`;
        adicionarToast('erro', msg);
        return { sucesso: false, mensagem: msg };
      }
    }

    if (user.senha !== senha) {
      const novasTentativas = user.tentativasFalhas + 1;
      const vaiBloquear = novasTentativas >= 3;
      const bloqueadoAte = vaiBloquear
        ? new Date(Date.now() + 3 * 60 * 1000).toISOString() // 3 minutos de bloqueio
        : null;

      setDb((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) =>
          u.id === user.id
            ? {
                ...u,
                tentativasFalhas: vaiBloquear ? 3 : novasTentativas,
                bloqueadoAte,
              }
            : u
        ),
        auditoria: [
          criarLog(
            'AUTENTICACAO',
            vaiBloquear ? 'CONTA_BLOQUEADA' : 'FALHA_LOGIN',
            vaiBloquear
              ? `Conta ${user.email} bloqueada por 3 minutos após 3 tentativas incorretas.`
              : `Tentativa incorreta (${novasTentativas}/3) para ${user.email}.`,
            user
          ),
          ...prev.auditoria,
        ],
      }));

      const msg = vaiBloquear
        ? '3 tentativas incorretas! Conta temporariamente bloqueada por segurança (US15).'
        : `Senha incorreta. Tentativa ${novasTentativas} de 3 antes do bloqueio.`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // Sucesso no login
    setDb((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) =>
        u.id === user.id ? { ...u, tentativasFalhas: 0, bloqueadoAte: null } : u
      ),
      auditoria: [
        criarLog(
          'AUTENTICACAO',
          'LOGIN_SUCESSO',
          `Autenticação realizada com sucesso como ${user.perfil}.`,
          user
        ),
        ...prev.auditoria,
      ],
    }));

    setUsuarioAtualId(user.id);
    adicionarToast('sucesso', `Bem-vindo(a), ${user.nome}!`);
    return { sucesso: true, mensagem: 'Login realizado com sucesso.' };
  };

  const trocarPerfilRapido = (usuarioId: string) => {
    const alvo = db.usuarios.find((u) => u.id === usuarioId);
    if (!alvo) return;
    setUsuarioAtualId(alvo.id);
    adicionarToast('info', `Sessão alternada para: ${alvo.nome} (${alvo.perfil})`);
  };

  const cadastrarUsuario = (dados: {
    nome: string;
    email: string;
    senha: string;
    perfil: PerfilUsuario;
    paisDelegacaoId?: string;
  }): FeedbackOperacao => {
    if (usuarioAtual.perfil !== 'ADMINISTRADOR') {
      const msg = 'Apenas Administradores podem cadastrar usuários no sistema (US15).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    if (
      db.usuarios.some(
        (u) => u.email.trim().toLowerCase() === dados.email.trim().toLowerCase()
      )
    ) {
      const msg = 'Já existe um usuário cadastrado com este e-mail.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const novo: Usuario = {
      id: gerarId('USR'),
      nome: dados.nome.trim(),
      email: dados.email.trim().toLowerCase(),
      senha: dados.senha,
      perfil: dados.perfil,
      paisDelegacaoId: dados.paisDelegacaoId,
      tentativasFalhas: 0,
      bloqueadoAte: null,
      ativo: true,
    };

    setDb((prev) => ({
      ...prev,
      usuarios: [...prev.usuarios, novo],
      auditoria: [
        criarLog(
          'USUARIO',
          'CADASTRAR_USUARIO',
          `Novo usuário ${novo.nome} (${novo.email}) criado com perfil ${novo.perfil}.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('sucesso', `Usuário ${novo.nome} cadastrado com sucesso!`);
    return { sucesso: true, mensagem: 'Usuário cadastrado.' };
  };

  const desbloquearUsuario = (usuarioId: string): FeedbackOperacao => {
    if (usuarioAtual.perfil !== 'ADMINISTRADOR') {
      return { sucesso: false, mensagem: 'Apenas Administradores podem desbloquear contas.' };
    }
    const alvo = db.usuarios.find((u) => u.id === usuarioId);
    if (!alvo) return { sucesso: false, mensagem: 'Usuário não encontrado.' };

    setDb((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) =>
        u.id === usuarioId ? { ...u, tentativasFalhas: 0, bloqueadoAte: null } : u
      ),
      auditoria: [
        criarLog(
          'USUARIO',
          'DESBLOQUEIO_CONTA',
          `Conta de ${alvo.email} desbloqueada manualmente pelo administrador.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('sucesso', `Conta de ${alvo.nome} desbloqueada!`);
    return { sucesso: true, mensagem: 'Conta desbloqueada.' };
  };

  // ==================== COMPETIÇÕES (US01, US02, US08) ====================
  const cadastrarCompeticao = (dados: {
    titulo: string;
    modalidade: Modalidade;
    categoria: 'Masculino' | 'Feminino' | 'Misto';
    data: string;
    horario: string;
    duracaoMin: number;
    localId: string;
    vagasMaximas: number;
    ehFinal: boolean;
  }): FeedbackOperacao => {
    if (!['ADMINISTRADOR', 'ORGANIZADOR'].includes(usuarioAtual.perfil)) {
      const msg = 'Permissão negada: apenas Organizadores ou Administradores podem cadastrar competições.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    if (!dados.titulo.trim() || !dados.data || !dados.horario || !dados.localId) {
      const msg = 'Preencha todos os campos obrigatórios: modalidade, título, data, horário e local.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const local = db.locais.find((l) => l.id === dados.localId);
    if (!local) {
      return { sucesso: false, mensagem: 'Local selecionado não existe.' };
    }

    if (local.status !== 'ATIVO') {
      const msg = `O local "${local.nome}" está em manutenção/inativo e não pode receber competições (US08/US09).`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const conflito = verificarConflitoHorarioLocal(
      db.competicoes,
      dados.localId,
      dados.data,
      dados.horario,
      dados.duracaoMin
    );

    if (conflito) {
      const msg = `Conflito de horário! "${local.nome}" já está ocupado por "${conflito.titulo}" às ${conflito.horario} em ${formatarDataBR(conflito.data)} (US01/US08).`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const nova: Competicao = {
      id: gerarId('COMP'),
      titulo: dados.titulo.trim(),
      modalidade: dados.modalidade,
      categoria: dados.categoria,
      data: dados.data,
      horario: dados.horario,
      duracaoMin: dados.duracaoMin || 90,
      localId: dados.localId,
      vagasMaximas: dados.vagasMaximas || 16,
      status: 'AGENDADA',
      ehFinal: dados.ehFinal,
      historicoAlteracoes: [],
    };

    setDb((prev) => ({
      ...prev,
      competicoes: [...prev.competicoes, nova],
      auditoria: [
        criarLog(
          'COMPETICAO',
          'CADASTRAR_COMPETICAO',
          `Competição "${nova.titulo}" (${MODALIDADES_INFO[nova.modalidade].nome}) agendada para ${formatarDataBR(nova.data)} às ${nova.horario} em ${local.nome}.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('sucesso', `Competição "${nova.titulo}" cadastrada com sucesso!`);
    return { sucesso: true, mensagem: 'Competição cadastrada com sucesso!' };
  };

  const editarCompeticao = (
    competicaoId: string,
    dados: {
      titulo: string;
      data: string;
      horario: string;
      duracaoMin: number;
      localId: string;
      vagasMaximas: number;
      status?: StatusCompeticao;
    }
  ): FeedbackOperacao => {
    if (!['ADMINISTRADOR', 'ORGANIZADOR'].includes(usuarioAtual.perfil)) {
      const msg = 'Permissão negada: apenas Organizadores ou Administradores podem editar competições.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const atual = db.competicoes.find((c) => c.id === competicaoId);
    if (!atual) return { sucesso: false, mensagem: 'Competição não encontrada.' };

    // US02: Apenas competições ainda não realizadas podem ser editadas
    if (atual.status === 'FINALIZADA') {
      const msg = 'Competições já finalizadas não podem ser editadas (US02).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const local = db.locais.find((l) => l.id === dados.localId);
    if (!local || local.status !== 'ATIVO') {
      const msg = 'O local selecionado está inativo/em manutenção (US08).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const conflito = verificarConflitoHorarioLocal(
      db.competicoes,
      dados.localId,
      dados.data,
      dados.horario,
      dados.duracaoMin,
      competicaoId
    );

    if (conflito) {
      const msg = `Conflito no local "${local.nome}": já ocupado por "${conflito.titulo}" às ${conflito.horario}.`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const mudouDataHorarioLocal =
      atual.data !== dados.data ||
      atual.horario !== dados.horario ||
      atual.localId !== dados.localId;

    const localAntigo = db.locais.find((l) => l.id === atual.localId);
    const resumoMudanca = `Alterado de [${formatarDataBR(atual.data)} ${atual.horario} em ${localAntigo?.nome}] para [${formatarDataBR(dados.data)} ${dados.horario} em ${local.nome}]`;

    // US02: Notificar atletas inscritos em caso de mudança de data, horário ou local
    const inscritos = obterInscritosConfirmados(db.inscricoes, competicaoId);
    const novasNotificacoes: Notificacao[] = [];

    if (mudouDataHorarioLocal && inscritos.length > 0) {
      novasNotificacoes.push({
        id: gerarId('NOT'),
        titulo: `Alteração de Agenda: ${dados.titulo}`,
        mensagem: `${inscritos.length} atleta(s) inscrito(s) foram notificados! Nova programação: ${formatarDataBR(dados.data)} às ${dados.horario} no local ${local.nome}.`,
        tipo: 'ALERTA',
        competicaoId,
        lida: false,
        criadaEm: new Date().toISOString(),
      });
    }

    setDb((prev) => ({
      ...prev,
      competicoes: prev.competicoes.map((c) =>
        c.id === competicaoId
          ? {
              ...c,
              titulo: dados.titulo.trim(),
              data: dados.data,
              horario: dados.horario,
              duracaoMin: dados.duracaoMin,
              localId: dados.localId,
              vagasMaximas: dados.vagasMaximas,
              status: dados.status || c.status,
              historicoAlteracoes: [
                {
                  id: gerarId('ALT'),
                  dataHora: new Date().toISOString(),
                  responsavel: usuarioAtual.nome,
                  descricao: resumoMudanca,
                },
                ...c.historicoAlteracoes,
              ],
            }
          : c
      ),
      notificacoes: [...novasNotificacoes, ...prev.notificacoes],
      auditoria: [
        criarLog(
          'COMPETICAO',
          'EDITAR_COMPETICAO',
          `Competição "${dados.titulo}" atualizada. ${resumoMudanca}. Atletas notificados: ${mudouDataHorarioLocal ? inscritos.length : 0}.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast(
      'sucesso',
      mudouDataHorarioLocal && inscritos.length > 0
        ? `Competição atualizada e ${inscritos.length} atleta(s) notificado(s)!`
        : 'Competição atualizada com sucesso!'
    );
    return { sucesso: true, mensagem: 'Competição editada com sucesso.' };
  };

  const alocarLocalCompeticao = (
    competicaoId: string,
    novoLocalId: string
  ): FeedbackOperacao => {
    const comp = db.competicoes.find((c) => c.id === competicaoId);
    if (!comp) return { sucesso: false, mensagem: 'Competição não encontrada.' };
    return editarCompeticao(competicaoId, {
      titulo: comp.titulo,
      data: comp.data,
      horario: comp.horario,
      duracaoMin: comp.duracaoMin,
      localId: novoLocalId,
      vagasMaximas: comp.vagasMaximas,
    });
  };

  // ==================== ATLETAS & INSCRIÇÕES (US04, US05, US06) ====================
  const cadastrarAtleta = (dados: {
    nome: string;
    paisId: string;
    dataNascimento: string;
    genero: 'Masculino' | 'Feminino';
    modalidades: Modalidade[];
  }): FeedbackOperacao => {
    if (usuarioAtual.perfil !== 'ADMINISTRADOR') {
      const msg = 'Permissão negada: apenas Administradores podem cadastrar novos atletas (US06/US15).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const nomeLimpo = dados.nome.trim();
    if (!nomeLimpo || !dados.paisId || !dados.dataNascimento || dados.modalidades.length === 0) {
      const msg = 'Preencha nome completo, país de origem, data de nascimento e ao menos uma modalidade.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // US06: Impedir atletas duplicados (mesmo nome e país)
    const duplicado = db.atletas.some(
      (a) =>
        a.nome.toLowerCase() === nomeLimpo.toLowerCase() && a.paisId === dados.paisId
    );
    if (duplicado) {
      const msg = 'Já existe um atleta cadastrado com este mesmo nome e país (US06).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // US06: Validar idade mínima conforme a modalidade
    const validacaoIdade = validarIdadeMinimaModalidades(
      dados.dataNascimento,
      dados.modalidades
    );
    if (!validacaoIdade.valido) {
      adicionarToast('erro', validacaoIdade.mensagem!);
      return { sucesso: false, mensagem: validacaoIdade.mensagem! };
    }

    const seq = String(db.atletas.length + 1).padStart(3, '0');
    const novo: Atleta = {
      id: gerarId('ATL'),
      codigoCredencial: `OLY-${dados.paisId}-${seq}`,
      nome: nomeLimpo,
      paisId: dados.paisId,
      dataNascimento: dados.dataNascimento,
      genero: dados.genero,
      modalidades: dados.modalidades,
    };

    setDb((prev) => ({
      ...prev,
      atletas: [...prev.atletas, novo],
      auditoria: [
        criarLog(
          'ATLETA',
          'CADASTRAR_ATLETA',
          `Atleta ${novo.nome} (${novo.codigoCredencial}) cadastrado para delegação ${novo.paisId}.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('sucesso', `Atleta ${novo.nome} (${novo.codigoCredencial}) cadastrado!`);
    return { sucesso: true, mensagem: 'Atleta cadastrado com sucesso!' };
  };

  const inscreverAtleta = (
    atletaId: string,
    competicaoId: string
  ): FeedbackOperacao => {
    if (!['ADMINISTRADOR', 'ORGANIZADOR', 'DELEGACAO'].includes(usuarioAtual.perfil)) {
      const msg = 'Permissão negada: apenas Delegações, Organizadores ou Administradores podem inscrever atletas.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const atleta = db.atletas.find((a) => a.id === atletaId);
    const comp = db.competicoes.find((c) => c.id === competicaoId);

    if (!atleta || !comp) {
      return { sucesso: false, mensagem: 'Atleta ou competição não encontrados.' };
    }

    if (
      usuarioAtual.perfil === 'DELEGACAO' &&
      usuarioAtual.paisDelegacaoId &&
      usuarioAtual.paisDelegacaoId !== atleta.paisId
    ) {
      const msg = `Como representante da delegação ${usuarioAtual.paisDelegacaoId}, você só pode inscrever atletas do seu país.`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    if (comp.status !== 'AGENDADA') {
      const msg = 'Só é possível inscrever atletas em competições com status AGENDADA.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // Validar idade mínima na modalidade da competição
    const valIdade = validarIdadeMinimaModalidades(atleta.dataNascimento, [
      comp.modalidade,
    ]);
    if (!valIdade.valido) {
      adicionarToast('erro', valIdade.mensagem!);
      return { sucesso: false, mensagem: valIdade.mensagem! };
    }

    // US04: Impedir inscrição duplicada na mesma competição
    const jaInscrito = db.inscricoes.some(
      (i) =>
        i.atletaId === atletaId &&
        i.competicaoId === competicaoId &&
        i.status === 'CONFIRMADA'
    );
    if (jaInscrito) {
      const msg = `${atleta.nome} já está inscrito(a) nesta competição (US04).`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // US04: Cada atleta só pode representar um país por modalidade
    const paisOutro = db.inscricoes.find(
      (i) =>
        i.atletaId === atletaId &&
        i.modalidade === comp.modalidade &&
        i.status === 'CONFIRMADA' &&
        i.paisRepresentadoId !== atleta.paisId
    );
    if (paisOutro) {
      const msg = `O atleta já representa outro país (${paisOutro.paisRepresentadoId}) nesta modalidade (US04).`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // Verificar limite de vagas
    const inscritosAtuais = obterInscritosConfirmados(db.inscricoes, competicaoId);
    if (inscritosAtuais.length >= comp.vagasMaximas) {
      const msg = `Limite de vagas atingido (${comp.vagasMaximas}/${comp.vagasMaximas}) para esta competição.`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const novaInscricao: InscricaoCompeticao = {
      id: gerarId('INS'),
      atletaId,
      competicaoId,
      paisRepresentadoId: atleta.paisId,
      modalidade: comp.modalidade,
      dataInscricao: new Date().toISOString(),
      status: 'CONFIRMADA',
      registradoPor: usuarioAtual.nome,
    };

    // Adiciona a modalidade ao perfil do atleta caso ele esteja se inscrevendo em outra modalidade (US04)
    const atletaTemMod = atleta.modalidades.includes(comp.modalidade);

    setDb((prev) => ({
      ...prev,
      atletas: atletaTemMod
        ? prev.atletas
        : prev.atletas.map((a) =>
            a.id === atletaId
              ? { ...a, modalidades: [...a.modalidades, comp.modalidade] }
              : a
          ),
      inscricoes: [...prev.inscricoes, novaInscricao],
      auditoria: [
        criarLog(
          'INSCRICAO',
          'INSCREVER_ATLETA',
          `Atleta ${atleta.nome} (${atleta.paisId}) inscrito em "${comp.titulo}".`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('sucesso', `${atleta.nome} inscrito(a) em "${comp.titulo}"!`);
    return { sucesso: true, mensagem: 'Inscrição confirmada!' };
  };

  const cancelarInscricao = (
    inscricaoId: string,
    motivo = 'Ajuste técnico da delegação'
  ): FeedbackOperacao => {
    if (!['ADMINISTRADOR', 'ORGANIZADOR', 'DELEGACAO'].includes(usuarioAtual.perfil)) {
      const msg = 'Permissão negada para cancelar inscrições.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const insc = db.inscricoes.find((i) => i.id === inscricaoId);
    if (!insc) return { sucesso: false, mensagem: 'Inscrição não encontrada.' };

    const comp = db.competicoes.find((c) => c.id === insc.competicaoId);
    const atleta = db.atletas.find((a) => a.id === insc.atletaId);

    if (
      usuarioAtual.perfil === 'DELEGACAO' &&
      usuarioAtual.paisDelegacaoId &&
      usuarioAtual.paisDelegacaoId !== insc.paisRepresentadoId
    ) {
      const msg = 'Você só pode cancelar inscrições de atletas da sua própria delegação.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // US05: O cancelamento só é permitido antes do início da competição
    if (comp && (comp.status !== 'AGENDADA' || competicaoJaIniciou(comp))) {
      const msg = 'Cancelamento negado: a competição já foi iniciada ou realizada (US05).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    setDb((prev) => ({
      ...prev,
      inscricoes: prev.inscricoes.map((i) =>
        i.id === inscricaoId
          ? {
              ...i,
              status: 'CANCELADA',
              canceladaEm: new Date().toISOString(),
              motivoCancelamento: motivo,
            }
          : i
      ),
      auditoria: [
        criarLog(
          'INSCRICAO',
          'CANCELAR_INSCRICAO',
          `Inscrição de ${atleta?.nome} em "${comp?.titulo}" cancelada. Motivo: ${motivo}. Vaga liberada imediatamente.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('info', `Inscrição cancelada e vaga liberada (histórico mantido para auditoria).`);
    return { sucesso: true, mensagem: 'Inscrição cancelada com sucesso.' };
  };

  // ==================== LOCAIS (US09, US10) ====================
  const cadastrarLocal = (dados: {
    nome: string;
    endereco: string;
    cidade: string;
    capacidade: number;
    modalidadesSuportadas: Modalidade[];
  }): FeedbackOperacao => {
    if (usuarioAtual.perfil !== 'ADMINISTRADOR') {
      const msg = 'Permissão negada: apenas Administradores podem cadastrar locais (US09/US15).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const nomeLimpo = dados.nome.trim();
    if (!nomeLimpo || !dados.endereco.trim() || dados.capacidade <= 0) {
      const msg = 'Informe nome do local, endereço válido e capacidade máxima positiva.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // US09: Impedir locais com mesmo nome
    if (db.locais.some((l) => l.nome.toLowerCase() === nomeLimpo.toLowerCase())) {
      const msg = 'Já existe um local cadastrado com este nome (US09).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const novo: Local = {
      id: gerarId('LOC'),
      nome: nomeLimpo,
      endereco: dados.endereco.trim(),
      cidade: dados.cidade.trim() || 'Vila Olímpica',
      capacidade: dados.capacidade,
      status: 'ATIVO',
      modalidadesSuportadas:
        dados.modalidadesSuportadas.length > 0
          ? dados.modalidadesSuportadas
          : ['ATLETISMO'],
    };

    setDb((prev) => ({
      ...prev,
      locais: [...prev.locais, novo],
      auditoria: [
        criarLog(
          'LOCAL',
          'CADASTRAR_LOCAL',
          `Arena "${novo.nome}" cadastrada com capacidade para ${novo.capacidade.toLocaleString('pt-BR')} espectadores.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast('sucesso', `Local "${novo.nome}" cadastrado e disponível para alocação!`);
    return { sucesso: true, mensagem: 'Local cadastrado com sucesso.' };
  };

  const alternarStatusLocal = (localId: string): FeedbackOperacao => {
    if (usuarioAtual.perfil !== 'ADMINISTRADOR') {
      const msg = 'Apenas Administradores podem alterar o status de manutenção de um local.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const local = db.locais.find((l) => l.id === localId);
    if (!local) return { sucesso: false, mensagem: 'Local não encontrado.' };

    const novoStatus: StatusLocal =
      local.status === 'ATIVO' ? 'MANUTENCAO' : 'ATIVO';

    setDb((prev) => ({
      ...prev,
      locais: prev.locais.map((l) =>
        l.id === localId ? { ...l, status: novoStatus } : l
      ),
      auditoria: [
        criarLog(
          'LOCAL',
          'ALTERAR_STATUS_LOCAL',
          `Local "${local.nome}" alterado para ${novoStatus === 'ATIVO' ? 'ATIVO' : 'EM MANUTENÇÃO'}.`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast(
      novoStatus === 'ATIVO' ? 'sucesso' : 'alerta',
      `Local "${local.nome}" marcado como ${novoStatus === 'ATIVO' ? 'Ativo' : 'Inativo para Manutenção'}.`
    );
    return { sucesso: true, mensagem: 'Status atualizado.' };
  };

  // ==================== RESULTADOS & RECORDES (US11, US12) ====================
  const registrarResultado = (dados: {
    competicaoId: string;
    atletaOuroId: string;
    atletaPrataId: string;
    atletaBronzeId: string;
    marcaOuro: string;
    marcaPrata: string;
    marcaBronze: string;
    novoRecordeOlimpico: boolean;
    observacoes?: string;
  }): FeedbackOperacao => {
    if (!['ADMINISTRADOR', 'ORGANIZADOR', 'ARBITRO'].includes(usuarioAtual.perfil)) {
      const msg = 'Permissão negada: apenas Árbitros, Organizadores ou Administradores podem registrar resultados.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const comp = db.competicoes.find((c) => c.id === dados.competicaoId);
    if (!comp) return { sucesso: false, mensagem: 'Competição não encontrada.' };

    // US11: Os resultados só podem ser registrados após o horário de início da competição
    if (!competicaoJaIniciou(comp)) {
      const msg = `Esta competição está agendada para ${formatarDataBR(comp.data)} às ${comp.horario}. Resultados só podem ser registrados após o horário de início (US11).`;
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    if (!dados.atletaOuroId || !dados.atletaPrataId || !dados.atletaBronzeId) {
      const msg = 'É obrigatório selecionar os atletas classificados em 1º, 2º e 3º lugar (US11).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const setPodio = new Set([
      dados.atletaOuroId,
      dados.atletaPrataId,
      dados.atletaBronzeId,
    ]);
    if (setPodio.size < 3) {
      const msg = 'Os atletas em 1º, 2º e 3º lugar devem ser distintos entre si.';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    // US11: Validar que os 3 atletas estão inscritos na competição
    const inscritosIds = new Set(
      obterInscritosConfirmados(db.inscricoes, comp.id).map((i) => i.atletaId)
    );
    if (
      !inscritosIds.has(dados.atletaOuroId) ||
      !inscritosIds.has(dados.atletaPrataId) ||
      !inscritosIds.has(dados.atletaBronzeId)
    ) {
      const msg = 'Todos os atletas do pódio devem estar regularmente inscritos nesta competição (US11).';
      adicionarToast('erro', msg);
      return { sucesso: false, mensagem: msg };
    }

    const atletaOuro = db.atletas.find((a) => a.id === dados.atletaOuroId)!;
    const atletaPrata = db.atletas.find((a) => a.id === dados.atletaPrataId)!;
    const atletaBronze = db.atletas.find((a) => a.id === dados.atletaBronzeId)!;

    const novoRes: Resultado = {
      id: gerarId('RES'),
      competicaoId: comp.id,
      atletaOuroId: dados.atletaOuroId,
      atletaPrataId: dados.atletaPrataId,
      atletaBronzeId: dados.atletaBronzeId,
      marcaOuro: dados.marcaOuro.trim() || '1º Lugar',
      marcaPrata: dados.marcaPrata.trim() || '2º Lugar',
      marcaBronze: dados.marcaBronze.trim() || '3º Lugar',
      novoRecordeOlimpico: dados.novoRecordeOlimpico,
      arbitroResponsavel: usuarioAtual.nome,
      registradoEm: new Date().toISOString(),
      observacoes: dados.observacoes?.trim(),
    };

    const novosRecordes: RecordeOlimpico[] = [];
    const novasNotifs: Notificacao[] = [];

    if (dados.novoRecordeOlimpico) {
      novosRecordes.push({
        id: gerarId('REC'),
        modalidade: comp.modalidade,
        prova: comp.titulo,
        marca: novoRes.marcaOuro,
        atletaNome: atletaOuro.nome,
        paisId: atletaOuro.paisId,
        dataRecorde: comp.data,
        edicao: 'SGO 2026',
        competicaoId: comp.id,
      });

      novasNotifs.push({
        id: gerarId('NOT'),
        titulo: `🏆 Novo Recorde Olímpico: ${comp.titulo}`,
        mensagem: `${atletaOuro.nome} (${atletaOuro.paisId}) conquistou o Ouro com marca histórica de ${novoRes.marcaOuro}!`,
        tipo: 'RECORDE',
        competicaoId: comp.id,
        lida: false,
        criadaEm: new Date().toISOString(),
      });
    }

    setDb((prev) => ({
      ...prev,
      competicoes: prev.competicoes.map((c) =>
        c.id === comp.id ? { ...c, status: 'FINALIZADA' } : c
      ),
      resultados: [
        ...prev.resultados.filter((r) => r.competicaoId !== comp.id),
        novoRes,
      ],
      recordes: [...novosRecordes, ...prev.recordes],
      notificacoes: [...novasNotifs, ...prev.notificacoes],
      auditoria: [
        criarLog(
          'RESULTADO',
          'REGISTRAR_RESULTADO',
          `Resultado oficial de "${comp.titulo}": 🥇 ${atletaOuro.nome} (${atletaOuro.paisId}), 🥈 ${atletaPrata.nome} (${atletaPrata.paisId}), 🥉 ${atletaBronze.nome} (${atletaBronze.paisId}).`
        ),
        ...prev.auditoria,
      ],
    }));

    adicionarToast(
      'sucesso',
      `Pódio registrado! Medalhas computadas automaticamente no Quadro de Medalhas.`
    );
    return { sucesso: true, mensagem: 'Resultado oficial registrado.' };
  };

  const marcarNotificacoesLidas = () => {
    setDb((prev) => ({
      ...prev,
      notificacoes: prev.notificacoes.map((n) => ({ ...n, lida: true })),
    }));
  };

  const restaurarDadosDemonstracao = () => {
    setDb(SEED_DATABASE);
    setUsuarioAtualId('USR-01');
    adicionarToast('info', 'Base de dados olímpica restaurada para o estado inicial de demonstração.');
  };

  return (
    <SgoContext.Provider
      value={{
        db,
        usuarioAtual,
        toasts,
        adicionarToast,
        removerToast,
        login,
        trocarPerfilRapido,
        cadastrarUsuario,
        desbloquearUsuario,
        cadastrarCompeticao,
        editarCompeticao,
        alocarLocalCompeticao,
        cadastrarAtleta,
        inscreverAtleta,
        cancelarInscricao,
        cadastrarLocal,
        alternarStatusLocal,
        registrarResultado,
        marcarNotificacoesLidas,
        restaurarDadosDemonstracao,
      }}
    >
      {children}
    </SgoContext.Provider>
  );
};

export function useSgo(): SgoContextValue {
  const ctx = useContext(SgoContext);
  if (!ctx) {
    throw new Error('useSgo deve ser utilizado dentro de um SgoProvider');
  }
  return ctx;
}
