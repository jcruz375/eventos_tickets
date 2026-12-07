---
name: testing-quality
description: >-
  Guides automated testing, linting, Stylelint BEM checks, Conventional Commits,
  CI workflows, and sprint Definition of Done across the @eventos monorepo.
  Covers Vitest unit/domain tests with in-memory repositories, integration and
  concurrency tests with Docker/Testcontainers, React Testing Library,
  jest-expo, and Playwright E2E. Use this skill when writing tests, configuring
  quality gates, or validating a sprint before completion.
---

# Testes, Qualidade & CI (`@eventos`)

## Pirâmide de Testes

| Camada | Ferramenta | Localização | O que validar |
| :--- | :--- | :--- | :--- |
| **Domínio & Use Cases (`api`)** | `Vitest` + repositórios *in-memory* | Colocated (`*.spec.ts`) | Invariantes, VOs (`Cpf`, `Money`, `TotpSecret`), virada de lote, cota 40% meia, limite CPF (incl. transferência), `transfer_cutoff_hours` |
| **Integração & Concorrência (`api`)** | `Vitest` + `Testcontainers` (Postgres/Redis/RabbitMQ) | `*.integration.spec.ts` | Mappers Drizzle, `UNIQUE` parcial, `SELECT FOR UPDATE`, `Promise.all` (20 reservas na mesma cadeira → **1 OK, 19 falhas**), Outbox, RabbitMQ delay/DLX, idempotência de webhook |
| **Componentes Web (`web`)** | `Vitest` + React Testing Library | Colocated (`*.spec.tsx`) | Renderização, interações, estados (`isLoading`, `isDisabled`), acessibilidade ARIA/teclado |
| **Mobile (`mobile`)** | `jest-expo` + RNTL | Colocated (`*.spec.tsx`) | Geração/validação TOTP (`-30s`, `0s`, `+30s`, falha em `±60s`), regras do scanner offline (Verde/Amarelo/Vermelho), dedupe `pending_sync` |
| **E2E (`web` + `api`)** | `Playwright` | `apps/web/e2e/*.e2e.ts` | Fluxos completos (organizador cria evento → fila → reserva → checkout Pix mock → carteira → transferência/estorno) |
| **Carga (`infra`)** | `k6` | `infra/k6/*.js` | Pico de abertura, disputa do mesmo assento, limites concorrentes |

## Regras para bons testes
- **Sem `any` nem `as any` em testes** (usar *factories/builders* tipados como `makeEvent()`, `makeOrder()`).
- Testes unitários de `domain/` e `application/` **não** podem depender de Docker, rede, relógio real (usar `vi.useFakeTimers()` / `IClock`) ou `Math.random()`.
- Testes de concorrência devem disparar operações em paralelo real (`Promise.allSettled`) contra PostgreSQL + Redis reais e **verificar o estado final no banco** (ex.: `sold + reserved <= capacity`, exatamente 1 `order_item` ativo por `seat_id`).
- Cada bug corrigido ganha um teste de regressão que falharia antes do fix.

## Lint, Formatação & Fronteiras
- **ESLint (flat config em `@eventos/eslint-config`):**
  - `@typescript-eslint/no-explicit-any: error`
  - `@typescript-eslint/explicit-function-return-type: error` (em funções exportadas/componentes)
  - Proibir imports relativos com 3+ níveis (`../../../`).
  - Regras de fronteira em `apps/api`: `domain/` sem libs de infra; módulos não importam `infrastructure/` de outro módulo.
  - `eslint-plugin-storybook` em `apps/web`.
- **Stylelint (`apps/web`):**
  - Validar nomenclatura BEM (`.bloco`, `&__elemento`, `&--modificador`).
  - Proibir aninhamento que não seja `&__`, `&--` ou pseudo-classes/media queries simples.
  - Proibir valores hexadecimais/rgb hardcoded fora de `@eventos/design-tokens`.
- **Prettier:** formatação única compartilhada na raiz.

## Git Hooks & Conventional Commits
- **Husky + lint-staged:** roda ESLint, Stylelint e Prettier apenas nos arquivos *staged* (`pre-commit`).
- **Commitlint (`commit-msg`):** impõe formato `<tipo>(<escopo>): <descrição curta>`:
  - Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `ci`, `build`.
  - Escopos sugeridos: `api`, `web`, `mobile`, `tokens`, `graphql`, `infra`, `docs`, `ci`, `identity`, `catalog`, `waiting-room`, `ticketing`, `payments`, `checkin`, `antifraud`.
  - Exemplo: `feat(ticketing): enforce partial unique index on active seat holds`

## CI (GitHub Actions)
Pipeline em `.github/workflows/ci.yml` usando **Turborepo** (cache + `--affected` quando aplicável):
1. `pnpm lint` (ESLint + Stylelint)
2. `pnpm typecheck`
3. `pnpm test` (unitários + integração com services/Testcontainers)
4. `pnpm build` (incluindo `build-storybook`)
5. E2E Playwright (em PRs para `main` ou job dedicado)

## Definition of Done (DoD) de cada Sprint
Antes de dar uma sprint como concluída:
- [ ] Todos os critérios de aceite da sprint em `docs/sprints.md` atendidos.
- [ ] `pnpm typecheck`, `pnpm lint` e `pnpm test` passando sem `any` e sem skips injustificados.
- [ ] Novos componentes Web possuem `*.stories.tsx` e `*.spec.tsx` (e zero lógica inline no JSX).
- [ ] Schemas `.graphql` alterados tiveram `@eventos/graphql` regenerado via Codegen.
- [ ] Nenhum segredo ou CPF em texto puro em logs ou código versionado.
- [ ] Migrations Drizzle geradas e testadas em banco limpo.
