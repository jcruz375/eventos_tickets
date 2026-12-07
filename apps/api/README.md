# `@eventos/api` — Núcleo Central

Backend em **Node.js + Express + TypeScript (`strict`) + GraphQL Yoga** organizado em **DDD clássico (4 camadas)**, com **Drizzle ORM** e **Pino** (com *redact* LGPD).

## Endpoints Atuais (Sprint 0)

- `GET /health` — status operacional (`{ status: 'ok', service: 'eventos-api', timestamp }`).
- `GET /ready` — readiness probe.
- `POST /graphql` — GraphQL Yoga com query `health`.

## Estrutura

- `src/shared/config/env.ts` — validação de variáveis de ambiente com Zod.
- `src/shared/infrastructure/logger/logger.ts` — logger Pino com *redact* de campos sensíveis.
- `src/shared/presentation/graphql/base.graphql` — scalars e contrato base GraphQL.
- `src/app.ts` / `src/server.ts` — inicialização Express + Yoga.
- `drizzle.config.ts` — configuração do Drizzle Kit para PostgreSQL.

## Scripts

```powershell
pnpm --filter @eventos/api dev
pnpm --filter @eventos/api typecheck
pnpm --filter @eventos/api lint
pnpm --filter @eventos/api test
pnpm --filter @eventos/api build
```
