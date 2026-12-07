---
description: Regras globais, arquitetura e convenções obrigatórias do monorepo @eventos (plataforma de eventos e ingressos).
---

# GEMINI.md — Plataforma de Eventos & Ingressos (`@eventos`)

Projeto de portfólio focado em **arquitetura de software (DDD)** e **engenharia de escala** com três experiências — **Comprador** (Web + Mobile), **Organizador** (Web) e **Portaria/Staff** (Mobile) — conectadas a um núcleo de estoque em tempo real, fila virtual, antifraude e observabilidade.

- **Referência arquitetural completa:** `docs/architecture.md`
- **Backlog por sprints:** `docs/sprints.md`
- **Regra de escopo:** implemente **apenas** o que pertence à sprint/tarefa solicitada. Não antecipe features de sprints futuras sem pedido explícito.

---

## 1. Monorepo & Stack

- **Gerenciador / Build:** `pnpm` workspaces + **Turborepo** (escopo `@eventos/*`).
- **`apps/api`**: Node.js + Express + TypeScript strict + **GraphQL Yoga** (schema-first + SSE Subscriptions) + REST pontual (`/health`, `/metrics`, `/webhooks/*`, `/uploads/*`) + **DDD clássico (4 camadas)** + **PostgreSQL + Drizzle ORM** + **Redis** + **RabbitMQ** + workers assíncronos.
- **`apps/web`**: React + **Next.js (App Router híbrido: RSC + `'use client'`)** + Route Groups `(buyer)` e `(organizer)` + **Atomic Design** + **SCSS Modules (BEM)** + **Radix UI** (headless) + **Storybook** + **TanStack Query** + `graphql-request` + **Zustand**.
- **`apps/mobile`**: React Native + **Expo + Expo Router** + Route Groups `(auth)`, `(buyer)` e `(staff)` + `StyleSheet.create` + **TOTP offline** + `expo-sqlite` criptografado + **TanStack Query** + **Zustand**.
- **`packages/`**: `@eventos/design-tokens`, `@eventos/graphql` (Codegen), `@eventos/eslint-config`, `@eventos/tsconfig`.
- **`infra/`**: `docker-compose.yml` com profiles (`core`, `observability`, `scale`, `loadtest`), Nginx, OpenTelemetry, Prometheus, Loki, Tempo, Grafana e scripts `k6`.

---

## 2. Convenções Globais de Código (Obrigatórias)

### TypeScript
- Tipagem forte em todo o repositório (`strict: true`).
- **`any` é proibido** (`@typescript-eslint/no-explicit-any: error`). Prefira `unknown` com *type guards* ou validação **Zod**.
- **Interfaces sempre com prefixo `I`**: `IBaseButtonProps`, `IOrderRepository`, `IReserveSeatsInput`.
- Tipagens de aplicação ficam em `props.ts` (componentes UI) ou `types.ts` (domínios/stores) — **nunca** use `props.d.ts` para tipos internos do projeto.
- Tipar explicitamente retornos de funções públicas/exportadas e genéricos de hooks/refs.
- Constantes e enums ficam em `constants.ts` dentro do domínio/componente; **sem strings ou números mágicos**.

### Nomenclatura & Imports
- Sempre usar o alias **`@/`** dentro de cada app; **proibido import relativo longo** (`../../../`).
- **Barrel files (`index.ts`) apenas por componente ou raiz de módulo** (ex.: `@/components/atoms/BaseButton`). **Proibido** mega-barrel por camada (ex.: `@/components/atoms/index.ts`) no Web para preservar *tree-shaking* e fronteiras RSC/Client do Next.js.
- Componentes em **PascalCase**: prefixo `Base*` para *atoms* reutilizáveis (`BaseButton`) e `The*` para componentes únicos de layout (`TheHeader`).
- Handlers com prefixo **`handle`** (`handleSubmit`); booleanos com **`is` / `has` / `can`** (`isLoading`, `hasError`, `canTransfer`).
- Stores **Zustand**: tudo em **`SNAKE_CASE` maiúsculo** (estados `SELECTED_SEATS`, `IS_DRAWER_OPEN`, getters/seletores derivados e actions `ADD_SEAT`). Hooks **TanStack Query** seguem `camelCase` (`useEventsQuery`, `useReserveSeatsMutation`).
- **Templates JSX/TSX:** nunca colocar lógica ou expressões complexas inline no `return (...)`; prepare variáveis, classes BEM, handlers e `useMemo` antes do `return`.
- **Arquivos colocated:** testes (`*.spec.ts` / `*.spec.tsx`) e stories (`*.stories.tsx`) ficam ao lado do arquivo-alvo.

### Git & Qualidade
- Commits obrigatoriamente em **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`, `ci:`), validados por Commitlint + Husky.
- Lint: ESLint + Prettier em todo o repo; **Stylelint** validando BEM/SCSS no `apps/web`.
- **Ambiente Windows (PowerShell):** ao instalar/alterar pacotes com `pnpm`, prefira comandos simples e diretos.

---

## 3. Invariantes Arquiteturais & de Domínio (Inegociáveis)

1. **Fronteiras entre Bounded Contexts (`apps/api`):** existem 7 módulos (`identity`, `catalog`, `waiting-room`, `ticketing`, `payments`, `checkin`, `antifraud`). Um módulo **nunca** importa `infrastructure/` ou tabelas Drizzle de outro módulo. Comunicação síncrona apenas via *Facade* exportada no `index.ts` do módulo; assíncrona via `outbox_events` → RabbitMQ.
2. **Domínio puro:** `domain/` não importa Express, GraphQL Yoga, Drizzle, Redis, RabbitMQ ou libs de infra.
3. **Concorrência & Zero Overselling:** **Redis** é escudo rápido (`SET NX EX`); **PostgreSQL** é sempre a fonte da verdade (`UNIQUE` parcial + `SELECT ... FOR UPDATE`). Toda transação com múltiplos locks segue a ordem determinística: `ticket_batches` (`id ASC`) → `sectors` (`id ASC`) → `event_cpf_quotas` → `seats` (`id ASC`).
4. **Virada automática de lote:** abre reservas no próximo lote quando `sold_count + reserved_count >= capacity`; se alguma reserva expirar antes de `sold_count >= capacity`, as vagas retornam ao lote anterior; o lote fecha definitivamente (`SOLD_OUT`) quando `sold_count >= capacity`. Lotes também respeitam `starts_at`/`ends_at` no `UseCase`.
5. **Limite por CPF & Meia-entrada:** cota de meia-entrada (padrão 40%) é validada por setor; `max_tickets_per_cpf` soma reservados ativos + adquiridos **e inclui ingressos recebidos via transferência nominal**.
6. **Transferência & QR Dinâmico:** transferir rotaciona `totp_secret`, incrementa `transfer_version` (invalidando o QR anterior imediatamente) e respeita `transfer_cutoff_hours` antes do evento.
7. **Segurança & LGPD nos logs:** **nunca** logar CPF em texto puro, senha, JWT, `totp_secret` ou dados de pagamento. Usar `cpfHash` (HMAC-SHA256 com *pepper*), `cpfMasked` (`***.456.789-**`), `userId`, `orderId`, `requestId` e `traceId`.
8. **Offline-first na portaria:** conflitos de entrada simultânea entre portões offline são resolvidos no sync (1º timestamp vence; 2º gera `CONFLICT_OFFLINE` + alerta em tempo real e métrica).
9. **Chaos Toggles:** endpoints de injeção de falha/latência só podem ser registrados quando `NODE_ENV !== 'production'`.

---

## 4. Mapa de Skills (`.agents/skills/`)

Carregue a skill correspondente antes de editar arquivos daquela área:

| Skill | Quando usar |
| :--- | :--- |
| `backend-ddd` | Criar/alterar módulos DDD, entidades, VOs, use cases, DTOs, mappers/repositórios Drizzle, DI manual, Zod, erros de domínio, auth JWT ou rotas REST pontuais em `apps/api`. |
| `graphql-yoga` | Schemas `.graphql`, resolvers, `DataLoader`, plugins Envelop (depth/complexity), SSE Subscriptions com Redis Pub/Sub e GraphQL Codegen (`@eventos/graphql`). |
| `frontend-react-bem` | Páginas Next.js App Router, componentes Atomic Design, SCSS Modules (BEM + `createBem`), Radix UI headless, Storybook, Zustand (`SNAKE_CASE`), TanStack Query e mapa SVG. |
| `mobile-expo` | Rotas Expo Router, componentes RN com `StyleSheet.create` + `@eventos/design-tokens`, auth `expo-secure-store`, carteira QR TOTP offline, scanner Staff e SQLite criptografado. |
| `scale-infra` | Docker Compose profiles, Nginx + SSE, locks Redis, Outbox + propagação W3C `traceparent`, RabbitMQ TTL/DLX, workers, Pino LGPD, Grafana LGTM, alertas YAML, Chaos e `k6`. |
| `testing-quality` | Testes unitários (`Vitest`), integração/concorrência (`Testcontainers`), RN (`jest-expo`), E2E (`Playwright`), ESLint/Stylelint, Commitlint, CI e fechamento de sprint. |
