# Vancin Academy

Plataforma de cursos, trilhas de aprendizagem e onboarding de clientes e funcionários do Ecossistema Vancin.

## Stack

- **Front-end:** React 19, Vite, TypeScript, Tailwind CSS, shadcn/ui, React Router
- **Backend:** [Supabase](https://supabase.com): Postgres com RLS, Auth e Edge Functions

## Rodando localmente

Pré-requisitos: Node.js 20+ e pnpm.

```bash
pnpm install
cp .env.example .env   # preencha com a URL e a chave anon do projeto Supabase
pnpm dev               # http://localhost:8090
```

## Estrutura

```
src/
  pages/          telas (vitrine, cursos, aulas, trilhas, áreas do aluno/funcionário, admin)
  components/     componentes da aplicação (+ ui/ do shadcn)
  contexts/       AuthContext: sessão e papel do usuário
  services/       academy.ts: todo o acesso ao banco passa por aqui
  lib/supabase/   cliente Supabase
supabase/
  migrations/     esquema do banco e regras de acesso (RLS)
  functions/      admin-users: admin cria/atualiza contas
  seed.sql        conteúdo inicial (cursos, módulos, aulas, trilhas)
```

## Papéis e acesso

| Papel | O que pode |
|---|---|
| `admin` | tudo: cria/edita conteúdo e gerencia contas |
| `funcionario` | lê todo o conteúdo, inclusive o interno |
| `aluno` | lê só o conteúdo público |
| visitante | lê só o conteúdo público |

Conteúdo interno = curso com `audience = 'funcionarios'` ou a trilha `trilha-interna-vancin`.
As regras ficam no banco (RLS), não só na interface. Toda conta nova nasce como `aluno`;
só um admin muda o papel.

## Scripts

| Comando | O que faz |
|---|---|
| `pnpm dev` | servidor de desenvolvimento |
| `pnpm build` | build de produção em `dist/` |
| `pnpm preview` | serve o build localmente |
| `pnpm lint` | oxlint |
| `pnpm format` | oxfmt |

## Histórico

O projeto começou no Skip, com backend PocketBase. Em dezembro de 2026 foi migrado para
Supabase e ficou independente; o código antigo do PocketBase está no histórico do Git.
