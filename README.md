# 🏅 Sistema de Gestão das Olimpíadas (SGO) — v2.0

Projeto desenvolvido para a disciplina de **Projeto de Software** — PUC Minas  
**Professor:** João Paulo Carneiro Aramuni  
**Curso:** Engenharia de Software — 4º Período  
**Alunos:** Gabriel dos Santos, Vinicius Ribeiro e Pedro Ballesteros

---

## 📋 Descrição do Sistema

O **Sistema de Gestão das Olimpíadas (SGO)** é uma plataforma web completa desenvolvida em **React 19 + TypeScript + Vite** para coordenar toda a operação de um evento olímpico:

- **Gestão de Competições e Calendário Cronológico** com prevenção automática de conflitos de horário/local e notificações aos atletas inscritos.
- **Credenciamento de Atletas e Inscrições por Delegação** com validação etária por modalidade, código de credencial (`OLY-PAIS-XXX`), perfil completo e histórico de medalhas.
- **Infraestrutura de Arenas Olímpicas** com controle de capacidade, status de manutenção preventiva, alocação inteligente e grade de disponibilidade por faixa de horário.
- **Súmula Oficial de Resultados e Homologação de Recordes Olímpicos (OR)** com validação de início da prova e atletas inscritos.
- **Quadro de Medalhas em Tempo Real** ordenado por Ouro → Prata → Bronze, gráficos comparativos, filtros por modalidade/período e **exportação oficial em PDF e Planilha CSV**.
- **Controle de Acesso Baseado em Perfis (RBAC) e Trilha de Auditoria** com 5 perfis (`Administrador`, `Organizador`, `Delegação`, `Árbitro`, `Visualizador`) e bloqueio temporário automático após 3 tentativas incorretas de senha.
- **Interface Moderna com Tema Claro/Escuro (Dark Mode)** inspirada na identidade visual olímpica.

---

## 🚀 Como Executar a Aplicação Localmente

Pré-requisito: **Node.js 18+** instalado.

```bash
# 1. Entrar na pasta do projeto
cd sistema-gestao-olimpiadas

# 2. Instalar as dependências
npm install

# 3. Iniciar o servidor de desenvolvimento
npm run dev
```

Acesse no navegador o endereço exibido no terminal (por padrão `http://localhost:5173`).

Para gerar o bundle otimizado de produção:

```bash
npm run build
```

### 🔐 Contas de Demonstração Pré-Cadastradas (Senha padrão: `123`)

Você também pode alternar instantaneamente entre perfis pelo seletor rápido no topo da interface:

| Perfil | E-mail | Permissões Principais |
|---|---|---|
| **Administrador** | `admin@sgo.olimpiadas.org` | Acesso total: cadastra atletas, locais, usuários, desbloqueia contas e audita logs |
| **Organizador** | `organizador@sgo.olimpiadas.org` | Cadastra/edita competições, aloca locais, gerencia inscrições e emite relatórios |
| **Delegação (BRA)** | `delegacao@sgo.olimpiadas.org` | Inscreve e cancela inscrições de atletas da sua delegação |
| **Árbitro Oficial** | `arbitro@sgo.olimpiadas.org` | Registra súmulas de resultados oficiais e homologa recordes olímpicos |
| **Visualizador** | `publico@sgo.olimpiadas.org` | Consulta calendário, perfis de atletas, disponibilidade, resultados e medalhas |

---

## ✨ Funcionalidades Implementadas

### Histórias de Usuário Atendidas (US01 a US15)
- **US01 — Cadastrar Competição:** Validação de campos obrigatórios e bloqueio de conflito de local + horário considerando duração.
- **US02 — Editar Competição:** Bloqueio de edição em provas já finalizadas, registro de histórico de alterações (data + responsável) e disparo automático de notificação para atletas inscritos.
- **US03 — Listar Competições:** Ordenação cronológica padrão, filtros combinados (modalidade, data, local, situação) e distinção visual entre provas realizadas e futuras.
- **US04 — Inscrever Atleta em Competição:** Valida atleta cadastrado, impede duplicidade na mesma prova, garante unicidade de país por modalidade e permite múltiplas modalidades.
- **US05 — Cancelar Inscrição de Atleta:** Permitido apenas antes do início da competição, com modal de confirmação, liberação imediata da vaga e preservação do registro para auditoria.
- **US06 — Cadastrar Atleta:** Validação de duplicidade (nome + país), geração automática de credencial olímpica e validação de idade mínima específica de cada modalidade.
- **US07 — Consultar Perfil de Atleta:** Busca rápida por nome ou código da credencial, exibindo dados pessoais, modalidades, participações e histórico detalhado de medalhas.
- **US08 — Alocar Local para Competição:** Valida disponibilidade do horário, aponta qual competição gera conflito e impede uso de arenas inativas.
- **US09 — Cadastrar Local:** Valida unicidade de nome, capacidade máxima, endereço e permite alternar modo **Ativo / Em Manutenção**.
- **US10 — Verificar Disponibilidade de Local:** Exibe grade visual de horários livres e ocupados por data + agenda completa alocada em tempo real.
- **US11 — Registrar Resultado de Competição:** Restrito a competições já iniciadas e atletas inscritos, exigindo 1º, 2º e 3º lugares distintos e computando medalhas automaticamente.
- **US12 — Consultar Resultado de Competição:** Exibe pódio completo com bandeiras, marcas/tempos e sinaliza provas ainda `"Pendentes"` para qualquer visitante.
- **US13 — Gerar Relatório de Medalhas por País:** Ranking automático Ouro → Prata → Bronze com **exportação direta para PDF (impressão formatada) e Planilha CSV**.
- **US14 — Filtrar Relatório de Medalhas:** Filtros em tempo real por modalidade esportiva e intervalo de datas, com botão para limpar filtros.
- **US15 — Autenticar Usuário no Sistema:** Login por e-mail/senha, controle estrito de permissões por perfil e bloqueio temporário automático após 3 tentativas incorretas.

### Novas Funcionalidades Extras (v2.0)
- **Dashboard Executivo em Tempo Real** com KPIs interativos, top delegações, mural de recordes e central de avisos.
- **Galeria e Homologação de Recordes Olímpicos (`OR`)** integrada ao registro de resultados da arbitragem.
- **Gráfico Visual de Desempenho por País** no módulo do Quadro de Medalhas.
- **Central de Notificações** no cabeçalho com contador de alertas não lidos.
- **Trilha Completa de Auditoria (Audit Log)** filtrável por módulo com autor, perfil e carimbo de data/hora.
- **Tema Claro / Escuro (Dark Mode)** persistido no navegador e botão de restauração rápida dos dados de demonstração.

---

## 📊 Diagramas UML (PlantUML Atualizados)

Os códigos-fonte atualizados encontram-se na pasta [`codigos/`](./codigos):

### Diagrama de Caso de Uso
<img width="560px" src="./imagens/diagrama-de-caso-de-uso.png"/>

### Diagrama de Classes
<img width="560px" src="./imagens/DiagramaDeClasses_Olimpiadas.png"/>

### Diagrama de Pacotes
<img width="560px" src="./imagens/DiagramaDePacotes_Olimpiadas.png"/>

### Diagrama de Componentes
<img width="560px" src="./imagens/diagrama-de-componentes.png"/>

### Diagrama de Implantação
<img width="560px" src="./imagens/DiagramaDeImplantacao_Olimpiadas.png"/>

---

## 📁 Estrutura do Repositório

```text
sistema-gestao-olimpiadas/
├── codigos/                         # Modelos UML em PlantUML (.puml) aprimorados
│   ├── diagrama-caso-de-uso.puml
│   ├── diagrama-de-classes.puml
│   ├── diagrama-de-pacotes.puml
│   ├── diagrama-de-componentes.puml
│   └── diagrama-de-implantação.puml
├── imagens/                         # Diagramas renderizados
├── src/                             # Código-fonte da aplicação Web SGO v2.0
│   ├── components/
│   │   ├── DashboardView.tsx
│   │   ├── CompeticoesView.tsx
│   │   ├── AtletasInscricoesView.tsx
│   │   ├── LocaisAgendaView.tsx
│   │   ├── ResultadosRecordesView.tsx
│   │   ├── QuadroMedalhasView.tsx
│   │   ├── AuditoriaUsuariosView.tsx
│   │   └── LoginModal.tsx
│   ├── constants/
│   │   └── modalidades.ts
│   ├── context/
│   │   └── SgoContext.tsx
│   ├── data/
│   │   └── seedData.ts
│   ├── services/
│   │   └── sgoRules.ts
│   ├── styles/
│   │   └── global.css
│   ├── types/
│   │   └── domain.ts
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🛠️ Tecnologias Utilizadas

- **React 19 + TypeScript 5 + Vite 6** — Aplicação SPA reativa e tipada
- **Lucide React** — Iconografia moderna da interface
- **CSS Custom Properties (Design System Olímpico)** — Layout responsivo com suporte nativo a Light/Dark Mode
- **Web Storage Engine** — Persistência local reativa de dados, sessões e auditoria
- **PlantUML** — Modelagem arquitetural e diagramas UML
