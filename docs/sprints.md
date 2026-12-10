# Backlog & Plano de Sprints — `@eventos`

A implementação está dividida em **9 sprints incrementais (Sprint 0 a Sprint 8)**. Cada sprint entrega um incremento executável, testado e pronto para commit/PR seguindo `GEMINI.md` e `docs/architecture.md`.

> **Como usar:** ao iniciar uma sprint, informe o número da sprint (ex.: _"Vamos executar a Sprint 0"_). Carregue apenas as skills listadas na sprint e conclua todos os critérios de aceite antes de avançar.

---

## Visão Geral

| Sprint       | Foco                                                     | Dependência | Status                                                           |
| :----------- | :------------------------------------------------------- | :---------- | :--------------------------------------------------------------- |
| **Sprint 0** | Fundação do Monorepo, Qualidade, Tokens & Docker `core`  | —           | Concluída                                                        |
| **Sprint 1** | Identity & Autenticação (API + Web + Mobile)             | Sprint 0    | Concluída                                                        |
| **Sprint 2** | Catalog, Lotes, MinIO & Mapa de Assentos (2 níveis)      | Sprint 1    | Concluída                                                        |
| **Sprint 3** | Reserva Temporária (10 min), Zero Overselling & Outbox   | Sprint 2    | Em revisão (pendente Git/Docker/amqplib)                         |
| **Sprint 4** | Checkout, Mock Gateway, Emissão, E-mail & Estorno        | Sprint 3    | Em revisão (pendente validação local Docker/Mailpit)             |
| **Sprint 5** | Sala de Espera, Fila Virtual & Tempo Real (SSE)          | Sprint 3–4  | Em revisão (pendente validação local Docker/SSE multi-instância) |
| **Sprint 6** | Mobile Comprador (Carteira TOTP Offline & Transferência) | Sprint 4–5  | Em revisão (pendente validação local Docker/Expo)                |
| **Sprint 7** | Mobile Portaria / Staff (Scanner & Offline-First SQLite) | Sprint 6    | Em revisão (pendente validação local Expo/Docker)                |
| **Sprint 8** | Antifraude, Torre de Controle (LGTM), Caos, Escala & E2E | Sprint 5–7  | Pendente                                                         |

---

## Sprint 0 — Fundação do Monorepo & Qualidade

**Objetivo:** subir a estrutura vazia do monorepo com todos os trilhos de qualidade, tokens compartilhados, Storybook e infraestrutura local `core`.
**Skills:** `testing-quality`, `frontend-react-bem`, `mobile-expo`, `scale-infra`

### Tarefas

- [x] Inicializar `pnpm-workspace.yaml`, `package.json` raiz (escopo `@eventos/*`), `turbo.json`, `.gitignore`, `.env.example` e `.nvmrc` (Node 22 LTS).
- [x] Criar `packages/tsconfig` (`base`, `node`, `nextjs`, `react-native` com `strict: true`).
- [x] Criar `packages/eslint-config` (flat config, `no-explicit-any: error`, proibição de `../../../`, fronteiras DDD, plugin Storybook) + Prettier.
- [x] Configurar **Husky**, **lint-staged** e **Commitlint** (Conventional Commits).
- [x] Criar `packages/design-tokens` gerando variáveis CSS/SCSS (Web) e objetos TypeScript (Mobile).
- [x] Criar `packages/graphql` com configuração inicial do **GraphQL Code Generator**.
- [x] Criar `apps/api` esqueleto (Express + GraphQL Yoga + `GET /health` + `base.graphql` + Drizzle config + Pino base + Vitest) e `apps/api/Dockerfile`.
- [x] Criar `apps/web` esqueleto (Next.js App Router + Route Groups `(buyer)` e `(organizer)` + SCSS Modules + helper `createBem` + **Stylelint BEM** + **Storybook** + Vitest/RTL + `BaseButton` de exemplo).
- [x] Criar `apps/mobile` esqueleto (Expo + Expo Router + Route Groups `(auth)`, `(buyer)` e `(staff)` + `metro.config.js` para monorepo pnpm + `jest-expo`).
- [x] Criar `infra/docker-compose.yml` com profile **`core`** (`postgres`, `redis`, `rabbitmq`, `minio`, `mailpit`) e profile **`api`** (`apps/api` containerizada).
- [x] Criar `.github/workflows/ci.yml` (`lint`, `typecheck`, `test`, `build`, `build-storybook`).

### Critérios de Aceite

- `docker compose -f infra/docker-compose.yml --profile core up -d` sobe saudável.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` passam na raiz via Turborepo.
- `BaseButton` renderiza no Storybook e no `apps/web` sem warnings de Stylelint; commit fora do padrão é bloqueado pelo Commitlint.

---

## Sprint 1 — Identity & Autenticação (API + Web + Mobile)

**Objetivo:** cadastro, login, logout e refresh com segurança real para Web (`HttpOnly` cookie) e Mobile (`Bearer` + `expo-secure-store`).
**Skills:** `backend-ddd`, `graphql-yoga`, `frontend-react-bem`, `mobile-expo`, `testing-quality`

### Tarefas

- [x] Criar `apps/api/src/shared/` (`Entity`, `ValueObject`, `DomainError`, `IDomainEvent`, `IUnitOfWork`, criptografia AES-256-GCM e HMAC-SHA256 `hashCpf`).
- [x] Implementar módulo DDD `identity`: `User`, `Email`, `Cpf` (dígitos verificadores + `cpf_encrypted`, `cpf_hash`, `cpf_masked`), hash `argon2id`, migration Drizzle `users`.
- [x] Implementar JWT Access curto (`15m`) + Refresh Token (`7d`) com família e rotação no Redis (`auth:rt:{familyId}`), revogando toda a família em detecção de reuso.
- [x] Expor `schema.graphql` (`register`, `login`, `refreshSession`, `logout`, `me`), contexto GraphQL aceitando cookie `HttpOnly` ou header `Authorization: Bearer`, e guards `requireAuth`/`requireRole`.
- [x] Rodar `@eventos/graphql` codegen.
- [x] Criar atoms/molecules base no `apps/web` (`BaseInput`, `BaseCard`, `BaseAlert`, `FormField`, `TheHeader`) com BEM, Storybook e testes.
- [x] Configurar TanStack Query + `graphql-request` + store Zustand de sessão (Web e Mobile, com **mutex de refresh** no Mobile).
- [x] Telas de login/cadastro e proteção de Route Groups por `role` no Web e no Mobile.

### Critérios de Aceite

- Testes unitários de `Cpf` e casos de uso com repositório _in-memory_.
- Teste de integração provando revogação da família inteira ao reutilizar um Refresh Token antigo.
- Login/refresh funciona via cookie `HttpOnly` no Web e via `expo-secure-store` no Mobile; nenhum CPF/senha/token aparece nos logs.

---

## Sprint 2 — Catalog, Lotes, MinIO & Mapa de Assentos

**Objetivo:** organizador cria e configura eventos completos; comprador descobre eventos e visualiza o mapa em 2 níveis.
**Skills:** `backend-ddd`, `graphql-yoga`, `frontend-react-bem`, `testing-quality`

### Tarefas

- [x] Implementar módulo DDD `catalog`: `Event`, `Sector` (`GENERAL_ADMISSION` / `SEATED`), `Seat`, `TicketBatch`, `Money` VO, migrations Drizzle (`events`, `sectors`, `seats`, `ticket_batches`) com `CHECK` constraints.
- [x] Upload de capa do evento via rota REST `POST /uploads/presign` (MinIO S3-compatível).
- [x] Geração automática da matriz de assentos numerados (`row_label`, `col_number`, `code`, corredores/bloqueados).
- [x] Regras de configuração: `max_tickets_per_cpf`, `half_price_ratio` (padrão `0.40` → `half_price_quota`), `transfer_cutoff_hours`, `reservation_ttl_seconds` (`600`), `max_concurrent_buyers`, lotes com `sort_order`, `capacity`, `starts_at`/`ends_at`.
- [x] Adicionar `DataLoader` por requisição (setores, lotes, assentos) + plugins **Envelop** (`maxDepth`, complexidade/custo, masking de erros, introspection desabilitada em prod).
- [x] Páginas públicas SSR no `apps/web` (`(buyer)`): listagem paginada e detalhe do evento com `prefetchQuery` + `HydrationBoundary`.
- [x] Painel `(organizer)` no Web: criação/edição de evento, setores, lotes e construtor visual da grade de assentos (usando Radix UI headless para modais/selects/tabs + BEM).
- [x] Componente de mapa em **2 níveis**: SVG clicável de setores (zoom/pan + teclado) → grade interativa de assentos (com Storybook).

### Critérios de Aceite

- Query aninhada de listagem executa sem N+1 (validado em teste com `DataLoader`).
- Query acima da profundidade máxima é rejeitada pelo Envelop.
- Organizador cria evento com Pista + Camarote + Cadeira Numerada e o comprador navega e inspeciona os dois níveis do mapa no Web.

---

## Sprint 3 — Reserva Temporária (10 min), Zero Overselling & Outbox

**Objetivo:** garantir concorrência impecável na seleção e expiração automática de reservas.
**Skills:** `backend-ddd`, `graphql-yoga`, `scale-infra`, `frontend-react-bem`, `testing-quality`

### Tarefas

- [x] Implementar migrations Drizzle de `orders`, `order_items` (com índice `UNIQUE` parcial `uq_active_seat_order_item`), `event_cpf_quotas` e `outbox_events`.
- [x] Implementar escudo Redis `RedisSeatLockService` (`SET NX EX 600` + liberação segura via script **Lua**).
- [x] Implementar middleware/helper de `Idempotency-Key` (`idem:{scope}:{key}`) e _rate limiting_ distribuído no Redis.
- [x] Implementar `ReserveSeatsUseCase` e `ReleaseExpiredReservationUseCase` (módulo `ticketing`):
  - Ordem determinística de `SELECT ... FOR UPDATE`: `ticket_batches` → `sectors` → `event_cpf_quotas` → `seats`.
  - Validação de cota 40% meia-entrada por setor e limite `max_tickets_per_cpf`.
  - Virada automática de lote (`sold + reserved >= capacity` abre próximo; expiração devolve ao lote anterior se `sold < capacity`; validação de `starts_at`/`ends_at`).
  - Gravação de `reservation.created` em `outbox_events` na mesma transação.
- [x] Configurar topologia RabbitMQ (`events.topic`, `reservations.delay` com TTL `600000ms` + DLX, `events.dlx` → `q.dead_letter`).
- [x] Criar processo `worker` com: `outbox-relay` (`FOR UPDATE SKIP LOCKED`), consumer `q.reservations.expire`, `reservation-sweeper` (backup SQL a cada 30s) e _scheduler_ de virada de lote por data/hora.
- [x] UI Web de seleção de assentos/meia-entrada, store Zustand (`SNAKE_CASE`), cronômetro regressivo rígido de 10 min e cancelamento/abandono voluntário.

### Pendências (requerem ação local)

- [x] Criar branch no padrão `feat-sprint-3-{tarefa da sprint}` (`feat-sprint-3-reserva-temporaria-outbox`) e realizar os commits por tarefa.
- [ ] Instalar `amqplib` e `@types/amqplib` em `apps/api` (`pnpm --filter @eventos/api add amqplib` e `pnpm --filter @eventos/api add -D @types/amqplib`) para ativar a conexão AMQP real no `RabbitMqMessageBroker`.
- [ ] Subir infraestrutura Docker `core` (`pnpm docker:core:up`), rodar `pnpm db:migrate` e executar os testes de concorrência/integração reais (`pnpm --filter @eventos/api test:integration`).

### Critérios de Aceite

- Teste de concorrência (`Promise.allSettled` com 20 requisições simultâneas no mesmo assento): **exatamente 1 sucesso e 19 `SEAT_UNAVAILABLE`**.
- Testes de concorrência validando cota 40% meia-entrada, limite por CPF (2 abas) e virada/retorno de lote após expiração.
- Reserva expirada volta automaticamente ao estoque via RabbitMQ delay e via `sweeper`.

---

## Sprint 4 — Checkout, Mock Payment Gateway, Emissão & Estorno

**Objetivo:** fechar o ciclo de compra (Pix/Cartão simulado via webhook), emissão de ingressos com `totp_secret`, e-mails e estorno pelo organizador.
**Skills:** `backend-ddd`, `graphql-yoga`, `scale-infra`, `frontend-react-bem`, `testing-quality`

### Tarefas

- [x] Implementar módulo DDD `payments` (`Payment`, porta `IPaymentGateway`, migration `payments`) + `mock-gateway` simulando Pix (QR mock) e Cartão com callback assíncrono `POST /webhooks/payments` assinado com **HMAC**.
- [x] Rota REST `POST /webhooks/payments`: validar assinatura com `crypto.timingSafeEqual`, garantir idempotência (`SELECT payment FOR UPDATE`).
- [x] Emissão de `tickets` (migration `tickets`): `reserved_count` → `sold_count`, geração de `totp_secret` criptografado (AES-256-GCM), `transfer_version = 1`, `ticket.issued` no Outbox, fechamento definitivo `SOLD_OUT` do lote quando `sold_count >= capacity`.
- [x] Worker `q.notifications.email` enviando e-mails transacionais (confirmação, estorno) via **Mailpit**.
- [x] Implementar `CancelAndRefundOrderUseCase` (organizador): estorna pagamento, marca `tickets` como `CANCELLED`, decrementa contadores e devolve assento imediatamente ao estoque público.
- [x] Telas Web: checkout (Pix/Cartão + envio de `Idempotency-Key`), carteira digital do comprador e tela de gestão/cancelamento de pedidos no painel do organizador.

### Pendências (requerem ação local)

- [ ] Subir infraestrutura Docker com `core` + `api` + `mock-gateway` (`pnpm docker:api:up`) e aplicar migrations (`pnpm db:migrate`).
- [ ] Executar testes de integração reais da Sprint 4 (`pnpm --filter @eventos/api test:integration`) contra Postgres e Redis reais.
- [ ] Validar fluxo ponta a ponta no navegador (reserva → checkout Pix/Cartão → webhook automático do `mock-gateway` → carteira `/wallet` → estorno no painel do organizador) e conferir e-mails no Mailpit (`http://localhost:8025`).

### Critérios de Aceite

- Enviar o mesmo webhook 3x seguidas gera **apenas 1 emissão** de ingresso.
- Webhook com assinatura HMAC inválida retorna `401`.
- Estorno manual invalida o ingresso e torna o assento reservável novamente de imediato; e-mails chegam no Mailpit.

---

## Sprint 5 — Sala de Espera, Fila Virtual & Tempo Real (SSE)

**Objetivo:** suportar mega-abertura de vendas com fila justa, atualizações ao vivo via SSE + Redis Pub/Sub e dashboard operacional do organizador.
**Skills:** `backend-ddd`, `graphql-yoga`, `scale-infra`, `frontend-react-bem`, `mobile-expo`, `testing-quality`

### Tarefas

- [x] Implementar módulo DDD `waiting-room` + migration `queue_announcements`.
- [x] Pré-venda / Sala de Espera (`SADD wr:{eventId}:members`).
- [x] Worker `queue-admission`:
  - Lock distribuído `lock:wr:open:{eventId}` no instante `sales_open_at`.
  - Sorteio justo **Fisher-Yates com `crypto.randomInt`** → `Redis ZSET` (`1..N`); chegadas tardias recebem `N + timestampMs`.
  - Loop de admissão (`1s`) controlando `max_concurrent_buyers`, gerando `Queue Pass Token` (`vq:{eventId}:pass:{userId}`) e calculando ETA.
- [x] Exigir header/token `Queue-Pass` válido no `ReserveSeatsUseCase` quando o evento estiver em modo fila (anti-bypass).
- [x] Implementar **GraphQL Subscriptions via SSE + Redis Pub/Sub** (conexão Redis subscriber dedicada + `unsubscribe` no `finally`):
  - `queueStatus(eventId)` (posição, ETA, avisos, `ADMITTED` + token)
  - `seatAvailabilityUpdated(eventId, sectorId)` (agrupado em **batch ~1s**)
  - `organizerLiveMetrics(eventId)` (vendas/min, tamanho da fila, estoque preso em carrinhos, taxa de abandono)
- [x] Mutation do organizador para publicar avisos na fila virtual em tempo real.
- [x] Módulo `monitoring` + consumer `q.metrics.realtime` atualizando projeções rápidas no Redis.
- [x] UI da Sala de Espera e Fila Virtual (Web + Mobile via SSE), mapa de assentos atualizando ao vivo e **Dashboard ao Vivo** no painel `(organizer)`.

### Pendências (requerem ação local)

- [x] Plugar `WaitingRoomPanel` (`/events/[slug]`, SSE `queueStatus`, header `x-queue-pass`) e `OrganizerLiveDashboard` (`/organizer/events/[id]`, SSE `organizerLiveMetrics`, `publishQueueAnnouncement`) nas rotas do Next.js.
- [ ] Subir infraestrutura Docker `core` + `api` (`pnpm docker:api:up`) e aplicar migration `0004_waiting_room_announcements.sql` (`pnpm db:migrate`).
- [ ] Rodar `@eventos/graphql` codegen contra o schema atualizado.
- [ ] Validar SSE multi-instância (2 réplicas da API via Redis Pub/Sub) e fluxo ponta a ponta no navegador e no Expo Mobile.

### Critérios de Aceite

- Usuários na Sala de Espera recebem posições aleatórias justas na abertura (sem vantagem por F5); quem chega depois vai para o final.
- Tentar chamar `reserveTickets` sem `Queue-Pass` válido retorna `QUEUE_PASS_INVALID`.
- Aviso do organizador e mudança de assento aparecem sem recarregar a página, inclusive entre **2 instâncias da API** via Redis Pub/Sub.

---

## Sprint 6 — Mobile Comprador (Carteira TOTP Offline & Transferência)

**Objetivo:** entregar a jornada completa do comprador no app Expo com QR Code dinâmico rotativo (funciona offline) e transferência nominal segura.
**Skills:** `mobile-expo`, `backend-ddd`, `graphql-yoga`, `testing-quality`

### Tarefas

- [x] Implementar telas `(buyer)` no `apps/mobile`: descoberta de eventos, detalhe, mapa de setores + seleção/reserva com cronômetro e checkout Pix/Cartão.
- [x] Implementar `TransferTicketUseCase` (módulo `ticketing`, migration `0005_ticket_transfers.sql`):
  - Validar titularidade e `status === 'ACTIVE'`.
  - Validar `transfer_cutoff_hours` antes de `starts_at`.
  - Validar **`max_tickets_per_cpf` do destinatário** (lock em `event_cpf_quotas` de origem e destino ordenados por `cpf_hash ASC`).
  - Rotacionar `totp_secret` e incrementar `transfer_version` (invalidando o QR anterior na hora).
  - Publicar `ticket.transferred` no Outbox → e-mail para remetente e destinatário (Mailpit).
- [x] Implementar carteira digital offline no Mobile: persistir `totpSecret` no `expo-secure-store`, gerar **QR Code TOTP (HMAC-SHA256, 30s, 8 dígitos)** no formato `ticketId:transferVersion:code` com barra de contagem regressiva.
- [x] Implementar tela de transferência nominal por CPF ou e-mail no Mobile (e no Web).

### Pendências (requerem ação local)

- [ ] Aplicar migration `0005_ticket_transfers.sql` (`pnpm db:migrate`) no Postgres Docker.
- [ ] Rodar `@eventos/graphql` codegen contra o schema atualizado.
- [ ] (Opcional) Instalar `react-native-svg` em `apps/mobile` caso deseje renderização vetorial SVG nativa no mapa de setores.
- [ ] Validar fluxo ponta a ponta no Expo (carteira TOTP em modo avião + transferência nominal com e-mail no Mailpit).

### Critérios de Aceite

- Testes `jest-expo` validando geração/rotação TOTP a cada 30s e funcionamento sem rede.
- Transferir ingresso invalida o QR anterior instantaneamente, bloqueia se ultrapassar `max_tickets_per_cpf` do amigo e bloqueia dentro de `transfer_cutoff_hours`.

---

## Sprint 7 — Mobile Portaria / Staff (Scanner & Offline-First)

**Objetivo:** check-in de alta velocidade por câmera que continua operando sem internet e detecta conflitos entre portões na reconexão.
**Skills:** `mobile-expo`, `backend-ddd`, `graphql-yoga`, `testing-quality`

### Tarefas

- [x] Implementar módulo DDD `checkin` + migration `checkin_logs` (`client_scan_id UK`).
- [x] Expor `downloadEventCheckinBundle(eventId)` (restrito a `STAFF`/`ORGANIZER`), `validateTicketOnline` e `syncOfflineCheckins(batch)` (com deduplicação por `clientScanId`, _first-scanned-wins_, retorno de delta incremental e publicação de `checkin.conflict`).
- [x] Criar camada `expo-sqlite` criptografada (AES-256-GCM com chave no `expo-secure-store`) no `apps/mobile` para ingressos do evento + tabela `pending_sync`.
- [x] Implementar telas `(staff)`: seleção de evento e portão, download e indicador de status offline/pendentes, scanner de câmera (`expo-camera`) com debounce (~2s).
- [x] Implementar validação TOTP local (`step - 1`, `step`, `step + 1` = ±30s) e feedback em tela cheia + **som** (`expo-audio`) + **vibração** (`expo-haptics`):
  - **Verde:** liberado + nome do titular, setor e inteira/meia.
  - **Vermelho:** já utilizado (ex.: _às 19h42 no Portão B_), inválido, transferido ou cancelado.
  - **Amarelo:** ingresso válido, porém de outro setor (não marca como usado).
- [x] Sync incremental automático a cada 10s quando online e imediato na reconexão + painel de alertas de `CONFLICT_OFFLINE` (no app Staff e ao vivo via SSE no painel do Organizador).

### Pendências (requerem ação local)

- [ ] Criar branch `feat/sprint-7-mobile-staff-scanner-offline-checkin` e realizar os commits por tarefa localmente (sandbox sem escrita em `.git/`).
- [ ] Instalar pacotes nativos no `apps/mobile`: `pnpm --filter @eventos/mobile add expo-sqlite expo-camera expo-audio expo-haptics`.
- [ ] Aplicar migration `0006_checkin_logs.sql` (`pnpm db:migrate`) no Postgres Docker.
- [ ] Validar fluxo ponta a ponta no Expo em modo avião (TOTP do comprador → scanner Staff Verde/Amarelo/Vermelho com áudio e hápticos → sync de conflito entre 2 aparelhos → alerta SSE ao vivo no painel do Organizador).

### Critérios de Aceite

- Em modo avião, o scanner valida o QR dinâmico TOTP gerado no app do comprador e distingue Verde, Amarelo e Vermelho com feedback sonoro/visual.
- Dois aparelhos/emuladores validando o mesmo ingresso offline sincronizam sem crash: 1º vence, 2º vira `CONFLICT_OFFLINE` e dispara alerta em tempo real ao organizador.
- Reenviar o mesmo `batch` (`clientScanId`) é 100% idempotente.

---

## Sprint 8 — Antifraude, Torre de Controle, Escala & Portfólio

**Objetivo:** completar antifraude, observabilidade ponta a ponta (Grafana LGTM), Chaos Engineering, escala horizontal com Nginx, benchmarks `k6` e E2E Playwright.
**Skills:** `backend-ddd`, `scale-infra`, `testing-quality`

### Tarefas

- [x] Implementar módulo DDD `antifraud` + migration `fraud_signals` + consumer `q.antifraud.evaluate`:
  - Regras: múltiplas contas no mesmo IP em janela curta, rajada de recusas de pagamento, excesso de transferências rápidas do mesmo ingresso, tentativas repetidas de estourar limite por CPF.
  - Marcar pedidos com score alto como `FLAGGED` + tela de revisão/cancelamento no painel `(organizer)`.
- [x] Adicionar profile **`observability`** no `infra/docker-compose.yml`: `otel-collector`, `prometheus`, `loki`, `tempo`, `grafana`.
- [x] Instrumentar **OpenTelemetry** (Express, Yoga, `pg`, `ioredis`, `amqplib`, HTTP) com propagação W3C (`traceparent`) via `outbox_events.trace_context_json` → headers AMQP → workers.
- [x] Finalizar **Pino LGPD** (`redact`, `cpfHash` HMAC, `cpfMasked`, `traceId`) + utilitário CLI dev para converter CPF → `cpfHash` para busca no Loki.
- [x] Expor métricas de negócio e sistema em `GET /metrics` + provisionar dashboards e **6 alertas YAML** no Grafana (`>5%` erro pagamento/2m, fila parada 30s, Outbox >50 ou >15s, `CONFLICT_OFFLINE`, DLQ não vazia, `p95 > 1s`).
- [x] Adicionar **Chaos Toggles** (`NODE_ENV !== 'production'`): latência 14s no pagamento, 20% recusa, webhook duplicado 3x, pausa do worker da fila.
- [x] Adicionar profile **`scale`**: `nginx` (load balancing + SSE sem buffering) + `api` (2–3 réplicas) + `worker` (2 réplicas) + `mock-gateway`.
- [x] Adicionar profile **`loadtest`** com 3 scripts **k6** (`opening-stampede.js`, `hot-seat-contention.js`, `half-price-and-cpf-limit.js`) e registrar comparativo (ex.: Postgres puro vs escudo Redis + DataLoader).
- [x] Criar suíte **Playwright E2E** cobrindo a jornada principal (organizador cria evento → fila → reserva → checkout Pix → carteira → transferência/estorno).
- [x] Escrever `README.md` raiz de portfólio com visão geral, diagramas, instruções de execução por profile, guia de simulação de crise e resultados dos testes `k6`.

### Pendências de Validação Manual / Docker

- [ ] Subir `--profile core --profile observability --profile scale` e validar trace distribuído no Grafana Tempo + logs no Loki sem CPF em texto puro.
- [ ] Executar Chaos de `20%` de recusa e pausa do worker e confirmar disparo dos alertas no Grafana.
- [ ] Rodar `k6` (`hot-seat-contention.js` com 200 VUs) contra o Nginx com réplicas e registrar métricas finais.
- [ ] Executar suíte `Playwright E2E` ponta a ponta contra o ambiente completo rodando.

### Critérios de Aceite

- Com Chaos de `14s` no pagamento, um único trace no **Grafana Tempo** mostra HTTP → Redis → Postgres → Outbox → RabbitMQ → Worker → Gateway (14s), linkado diretamente ao log no **Loki** sem nenhum CPF em texto puro.
- Chaos de `20%` de recusa e pausa do worker disparam os alertas configurados no Grafana.
- `k6` (`hot-seat-contention.js` com 200 VUs na mesma cadeira) registra **1 sucesso, 199 rejeições e 0 overselling** atrás do Nginx com 2+ réplicas da API.
- `Playwright E2E` e pipeline completo de CI passam no verde.
