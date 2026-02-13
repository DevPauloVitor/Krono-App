<div align="center">

# Krono

**Rastreamento de tempo inteligente para quem trabalha por conta própria.**

[![Tauri](https://img.shields.io/badge/Tauri-v2-24C8D8?logo=tauri&logoColor=white)](https://tauri.app)
[![SolidJS](https://img.shields.io/badge/SolidJS-1.9-2C4F7C?logo=solid&logoColor=white)](https://www.solidjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/Licença-MIT-green.svg)](LICENSE)

</div>

<br />

## Sobre

O **Krono** é um aplicativo desktop leve e rápido, feito para **freelancers** e profissionais autônomos que precisam de clareza sobre como gastam suas horas de trabalho.

Registre tarefas, acompanhe o tempo por projeto, saiba exatamente quanto cobrar dos seus clientes — tudo em uma interface limpa, sem cadastro, sem nuvem, sem assinatura. Seus dados ficam no seu computador.

<br />

## Funcionalidades

| | Funcionalidade | Descrição |
|---|---|---|
| **Timer** | Cronômetro por tarefa | Inicie e pare com um clique. Retome de onde parou. |
| **Projetos** | Organização por projeto | Agrupe tarefas, veja o tempo total investido em cada projeto. |
| **Clientes** | Valor/hora (R$) | Cadastre clientes com preço por hora e acompanhe seus ganhos. |
| **Relatórios** | Gráficos e estatísticas | Filtre por semana, mês, ano ou período personalizado. |
| **Resumo** | Barra lateral | Veja de relance o tempo da semana e quantidade de tarefas. |
| **Offline** | 100% local | Dados armazenados em SQLite, sem depender de internet. |

<br />

## Stack

| Camada | Tecnologia |
|--------|------------|
| Interface | [SolidJS](https://www.solidjs.com) + [Tailwind CSS v4](https://tailwindcss.com) |
| Desktop | [Tauri v2](https://tauri.app) |
| Linguagem | TypeScript + Rust |
| Banco de dados | SQLite |
| Build | [Vite](https://vitejs.dev) + [Bun](https://bun.sh) |

<br />

## Início rápido

### Pré-requisitos

- [Bun](https://bun.sh) (ou Node.js)
- [Rust](https://www.rust-lang.org/tools/install)
- [Dependências do Tauri](https://v2.tauri.app/start/prerequisites/) para o seu SO

### Instalação

```bash
git clone https://github.com/T4l3s/krono-app.git
cd krono
bun install
```

### Desenvolvimento

```bash
bun tauri dev
```

### Build

```bash
bun tauri build
```

O binário será gerado em `src-tauri/target/release/`.

<br />

## Estrutura do projeto

```
src/
├── types/          Interfaces e tipos centralizados
├── lib/            Utilitários e constantes
├── stores/         Estado global (router, timer, notificações)
├── services/       Camada de acesso ao banco (CRUD)
├── components/     Componentes reutilizáveis (SideBar, Header, Button)
├── pages/          Páginas da aplicação (Tasks, Projects, Clients, Reports)
└── App.tsx         Layout principal e roteamento
```

<br />

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE) para mais informações.
