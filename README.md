# Plataforma de Eventos & Ingressos (`@eventos`)

Monorepo **Turborepo + pnpm workspaces** com arquitetura DDD modular, tempo real via SSE + Redis Pub/Sub, fila virtual, portaria offline-first e observabilidade.

## Mapa do Monorepo

| Workspace / Diretório    | Descrição                                                                                                             | Documentação                                                         |
| :----------------------- | :-------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------- |
| `apps/api`               | Núcleo Central: Express + GraphQL Yoga + DDD (4 camadas) + Drizzle + Pino                                             | [apps/api/README.md](apps/api/README.md)                             |
| `apps/web`               | Loja & Painel: Next.js App Router + SCSS Modules (BEM) + Storybook                                                    | [apps/web/README.md](apps/web/README.md)                             |
| `apps/mobile`            | App Comprador & Portaria: Expo + Expo Router + `StyleSheet`                                                           | [apps/mobile/README.md](apps/mobile/README.md)                       |
| `packages/design-tokens` | Tokens compartilhados (CSS, SCSS e TypeScript)                                                                        | [packages/design-tokens/README.md](packages/design-tokens/README.md) |
| `packages/graphql`       | Contratos e tipos gerados via GraphQL Code Generator                                                                  | [packages/graphql/README.md](packages/graphql/README.md)             |
| `packages/eslint-config` | Regras ESLint 9 flat config + fronteiras DDD                                                                          | [packages/eslint-config/README.md](packages/eslint-config/README.md) |
| `packages/tsconfig`      | Presets TypeScript `strict: true`                                                                                     | [packages/tsconfig/README.md](packages/tsconfig/README.md)           |
| `infra`                  | Docker Compose com profiles (`core`, `api`, etc.)                                                                     | [infra/README.md](infra/README.md)                                   |
| `docs`                   | Arquitetura (`docs/architecture.md`), Backlog Técnico (`docs/sprints.md`) e Plano de Produto (`docs/plan/sprints.md`) | [docs/architecture.md](docs/architecture.md)                         |
| `GEMINI.md`              | Regras globais e convenções do projeto                                                                                | [GEMINI.md](GEMINI.md)                                               |

## Pré-requisitos

- **Node.js 22 LTS** (`.nvmrc`)
- **pnpm 10** (`npm install -g pnpm@10`)
- **Docker Desktop** (para os serviços locais do perfil `core`)

> **Dica (Windows PowerShell):** se a política de execução (`ExecutionPolicy`) bloquear scripts `.ps1`, utilize `pnpm.cmd` e `npm.cmd` no lugar de `pnpm` e `npm`.

## Como continuar de casa (Passo a passo)

1. Atualize o repositório:
   ```powershell
   git pull
   ```
2. Crie o arquivo `.env` a partir do exemplo:
   ```powershell
   Copy-Item .env.example .env
   ```
   _(Linux/macOS: `cp .env.example .env`)_
3. Instale as dependências:
   ```powershell
   pnpm install
   ```
4. Gere os tokens e os tipos GraphQL:
   ```powershell
   pnpm --filter @eventos/design-tokens build
   pnpm codegen
   pnpm --filter @eventos/graphql build
   ```
5. Suba os serviços essenciais (`core`) e a API (`@eventos/api`) no Docker (já aplica as migrations automaticamente no boot e mantém hot-reload de código, `.graphql` e `drizzle/` sem reiniciar o container):
   ```powershell
   pnpm docker:up
   docker compose -f infra/docker-compose.yml --profile core --profile api ps
   ```
   _(Atalho equivalente: `pnpm run up` ou `pnpm docker:api:up`. Nota: `pnpm up` sem `run` é o comando nativo de atualização de pacotes do `pnpm`. Para subir apenas a infraestrutura sem o container da API, use `pnpm docker:core:up`. Para logs da API no Docker: `pnpm docker:logs`; para derrubar: `pnpm docker:down`.)_
   - **Reload rápido de banco e backend (sem reiniciar o container):**
     - `pnpm db:migrate` — aplica migrations pendentes e recarrega a API em execução.
     - `pnpm db:seed` — executa o seed idempotente e recarrega a API em execução.
     - `pnpm db:reload` — aplica migrations + seed e recarrega a API em execução.
     - `pnpm api:reload` — força apenas o reload rápido do processo da API.
6. Valide todos os _quality gates_:
   ```powershell
   pnpm lint
   pnpm lint:styles
   pnpm typecheck
   pnpm test
   pnpm build
   pnpm --filter @eventos/web build-storybook
   ```
7. Inicie os servidores de desenvolvimento locais (Web/Mobile) consumindo a API dockerizada:
   ```powershell
   pnpm dev --filter='!@eventos/api'
   ```
   _(Se preferir rodar também a API localmente com hot-reload em vez do container, suba apenas `pnpm docker:core:up` no passo 5 e rode `pnpm dev`.)_

## Portas Padrão

| Serviço / App              | Porta            | URL                                         |
| :------------------------- | :--------------- | :------------------------------------------ |
| API (`@eventos/api`)       | `4000`           | `http://localhost:4000/health` · `/graphql` |
| Web (`@eventos/web`)       | `3000`           | `http://localhost:3000` · `/organizer`      |
| Storybook (`@eventos/web`) | `6006`           | `http://localhost:6006`                     |
| Mobile (`@eventos/mobile`) | `8081`           | Expo Dev Server                             |
| PostgreSQL                 | `5432`           | `localhost:5432`                            |
| Redis                      | `6379`           | `localhost:6379`                            |
| RabbitMQ (AMQP / UI)       | `5672` / `15672` | `http://localhost:15672`                    |
| MinIO (API / Console)      | `9000` / `9001`  | `http://localhost:9001`                     |
| Mailpit (SMTP / UI)        | `1025` / `8025`  | `http://localhost:8025`                     |

## Conventional Commits

O repositório usa **Husky + Commitlint** (`commitlint.config.mjs`). Tipos aceitos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `ci`, `build`.

Exemplo para commitar esta base da Sprint 0:

```powershell
git add .
git commit -m "chore(infra): bootstrap sprint 0 monorepo foundation"
```
