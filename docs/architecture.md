# Arquitetura — Plataforma de Eventos & Ingressos (`@eventos`)

Documento de referência arquitetural da plataforma, contemplando três experiências (**Comprador**, **Organizador** e **Equipe de Portaria/Staff**) conectadas a um núcleo central de estoque em tempo real, fila virtual justa, antifraude e observabilidade.

---

## 1. Stack e Decisões Consolidadas

| Camada | Escolha | Observações |
| :--- | :--- | :--- |
| **Monorepo** | **Turborepo + pnpm workspaces** | Escopo `@eventos/*`: `apps/` (`api`, `web`, `mobile`) + `packages/` |
| **Macro-arquitetura** | **Monólito Modular (DDD) + Workers** | 7 *Bounded Contexts* com fronteiras rígidas; workers independentes |
| **API** | **Híbrida: GraphQL + REST pontual** | `/graphql` (web/mobile); REST para `/health`, `/metrics`, `/webhooks/*`, `/uploads/*` |
| **GraphQL** | **Schema-first + GraphQL Yoga + Codegen** | `DataLoader`, limite de profundidade/complexidade, **SSE Subscriptions** nativo |
| **Tempo real** | **SSE (Yoga) + Redis Pub/Sub** | Distribui eventos entre múltiplas réplicas da API atrás do Nginx |
| **Backend DDD** | **Node + Express + TypeScript strict** | DDD clássico (4 camadas, sem CQRS), *Domain Events*, DI manual, **Zod**, exceções tipadas |
| **Banco & ORM** | **PostgreSQL + Drizzle ORM** | Entidades de domínio puras, isoladas do ORM por `Mappers` |
| **Cache & Broker** | **Redis + RabbitMQ (AMQP)** | Redis (cache, locks, fila ZSET, rate limit, idempotência, Pub/Sub) · RabbitMQ (eventos, atraso TTL, DLQ) |
| **Auth** | **JWT próprio (Access + Refresh)** | `argon2`, rotação + detecção de reuso no Redis; `HttpOnly` cookie no Web, `expo-secure-store` + `Bearer` no Mobile |
| **Storage & E-mail** | **MinIO (S3 local) + Mailpit** | Capas via URL pré-assinada; visualização local de e-mails transacionais |
| **Observabilidade** | **Grafana LGTM + OpenTelemetry + Pino** | Prometheus (métricas), Loki (logs com `cpfHash` LGPD), Tempo (traces), Grafana Alerting |
| **Escala & Caos** | **Nginx (2+ réplicas) + k6 + Chaos Toggles** | Mock Payment Gateway com injeção controlada de falhas e latência (apenas não-prod) |
| **Web** | **Next.js (App Router híbrido) + React** | 1 app com Route Groups `(buyer)` e `(organizer)`; RSC + `'use client'` nas ilhas interativas |
| **Estado & Fetch** | **TanStack Query + `graphql-request` + Zustand** | Server state separado de client state; *selectors* granulares; `SNAKE_CASE` só no Zustand |
| **UI & CSS (Web)** | **SCSS Modules (BEM) + Atomic Design + Storybook** | Helper `createBem` para JSX limpo; HTML nativo nos *atoms* + **Radix UI** (headless) nos complexos |
| **Mapa de Assentos** | **2 níveis: SVG de setores + Grade configurável** | Fileira/coluna em JSON; acessível no Web e espelhado no Mobile (`react-native-svg`) |
| **Mobile** | **React Native (Expo + Expo Router)** | 1 app `(auth)`, `(buyer)` e `(staff)` por perfil; `StyleSheet.create` + `@eventos/design-tokens`; **TOTP offline** em SQLite criptografado |
| **Qualidade & CI** | **Vitest + Testcontainers + jest-expo + Playwright** | ESLint (`no-explicit-any: error`), Prettier, Stylelint (BEM), Husky, Commitlint, GitHub Actions |
| **Agente (IA)** | **Antigravity** | `GEMINI.md` + `.agents/skills/<nome>/SKILL.md` |

---

## 2. Regras de Negócio Críticas Definidas

1. **Virada automática de lote:**
   - **Por quantidade:** quando `sold_count + reserved_count >= capacity`, o sistema já libera reservas no próximo lote (`sort_order + 1`) para evitar travar compradores enquanto carrinhos pensam. Se alguma reserva do lote anterior expirar **antes** de `sold_count >= capacity`, aquelas vagas retornam ao lote anterior. O lote fecha definitivamente como `SOLD_OUT` quando `sold_count >= capacity`.
   - **Por data/hora:** *scheduler* no worker atualiza status conforme `starts_at`/`ends_at`, **e** o `UseCase` sempre valida a janela temporal em tempo de reserva.
2. **Limite por CPF (`max_tickets_per_cpf`):** soma ingressos reservados ativos + ingressos adquiridos **e também inclui ingressos recebidos por transferência nominal** (evita burlar o teto via contas de terceiros).
3. **Cota legal de meia-entrada:** validada por **setor** (`half_price_quota = FLOOR(capacity * half_price_ratio)`, padrão `0.40`).
4. **Transferência nominal & QR dinâmico:** rotaciona o `totp_secret` e incrementa `transfer_version`, invalidando o código original instantaneamente. Bloqueada automaticamente dentro da janela `transfer_cutoff_hours` antes de `starts_at` (padrão configurável, ex.: 2h).
5. **Conflito offline na portaria (Teorema CAP):** se dois portões 100% offline validarem o mesmo ingresso antes do sinal voltar, o sync aplica *first-scanned-wins* (menor timestamp `scanned_at` prevalece) e marca o segundo como `CONFLICT_OFFLINE`, disparando alerta ao vivo ao organizador e métrica no Grafana.

---

## 3. Arquitetura de Containers (Docker Compose Profiles)

O arquivo `infra/docker-compose.yml` isola os serviços em **4 profiles** para manter o desenvolvimento diário leve:

| Profile | Containers | Quando usar |
| :--- | :--- | :--- |
| `core` | `postgres`, `redis`, `rabbitmq`, `minio`, `mailpit` | Desenvolvimento diário |
| `observability` | `otel-collector`, `prometheus`, `loki`, `tempo`, `grafana` | Inspecionar traces, logs unificados, dashboards e alertas |
| `scale` | `nginx`, `api` (2–3 réplicas), `worker` (2 réplicas), `mock-gateway` | Testar load balancing e comportamento *stateless* |
| `loadtest` | `k6` | Benchmarks de pico e provas antes/depois |

```mermaid
flowchart LR
    subgraph clients["Clientes"]
        web["Web Next.js (Buyer + Organizer)"]
        mobile["Mobile Expo (Buyer + Staff)"]
        k6["k6 Load Tests"]
    end

    subgraph edge["Borda (profile: scale)"]
        nginx["Nginx Load Balancer + SSE"]
    end

    subgraph compute["Aplicação Node.js"]
        api1["API Express + Yoga #1"]
        api2["API Express + Yoga #2"]
        worker["Workers (Outbox, Fila, Sweeper, Consumers)"]
        mockgw["Mock Payment Gateway + Chaos API"]
    end

    subgraph data["Dados e Infra (profile: core)"]
        pg["PostgreSQL"]
        redis["Redis (Cache, Locks, ZSET, PubSub)"]
        rmq["RabbitMQ (AMQP + DLX)"]
        minio["MinIO (S3 Local)"]
        mailpit["Mailpit (SMTP Dev)"]
    end

    subgraph obs["Torre de Controle (profile: observability)"]
        otel["OpenTelemetry Collector"]
        prom["Prometheus"]
        loki["Grafana Loki"]
        tempo["Grafana Tempo"]
        grafana["Grafana (Dashboards + Alertas)"]
    end

    web --> nginx
    mobile --> nginx
    k6 --> nginx
    nginx --> api1
    nginx --> api2

    api1 --> pg
    api2 --> pg
    api1 --> redis
    api2 --> redis
    api1 --> minio
    api2 --> minio
    api1 --> mockgw
    mockgw -- "POST /webhooks/payments" --> nginx

    worker --> pg
    worker --> redis
    worker --> rmq
    worker --> mailpit
    api1 -. "SSE via PubSub" .-> redis
    api2 -. "SSE via PubSub" .-> redis

    api1 -. "OTLP" .-> otel
    api2 -. "OTLP" .-> otel
    worker -. "OTLP" .-> otel
    mockgw -. "OTLP" .-> otel

    otel --> prom
    otel --> loki
    otel --> tempo
    prom --> grafana
    loki --> grafana
    tempo --> grafana
```

---

## 4. Bounded Contexts (DDD Clássico em 4 Camadas)

O backend (`apps/api/src/modules/`) organiza-se em **7 Bounded Contexts** + `monitoring` (projeções ao vivo do organizador) + `shared/`:

| Módulo | Responsabilidade |
| :--- | :--- |
| `identity` | Usuários, papéis (`BUYER`, `ORGANIZER`, `STAFF`), `Cpf` (validação, AES-256-GCM, hash HMAC, máscara), `argon2`, JWT Access + Refresh com rotação/família no Redis. |
| `catalog` | Eventos, setores (`GENERAL_ADMISSION` / `SEATED`), layout SVG/JSON, assentos (`seats`), lotes (`ticket_batches`) com virada por quantidade ou data/hora, limite CPF, cota meia-entrada, trava de transferência, upload MinIO. |
| `waiting-room` | Sala de Espera pré-abertura, sorteio justo (`crypto.randomInt` / Fisher-Yates), Fila Virtual (`Redis ZSET`), ETA, *Queue Pass Token*, avisos do organizador via SSE. |
| `ticketing` | Reservas temporárias (10 min TTL), concorrência (Redis + Postgres), pedidos (`orders`), validação meia-entrada/CPF, emissão de ingressos (`tickets`) com `totp_secret` + `transfer_version`, transferência nominal, cancelamento/estorno com devolução imediata do assento. |
| `payments` | Porta `IPaymentGateway`, integração com Mock Pix/Cartão, webhook REST `POST /webhooks/payments` (HMAC + idempotência), estornos. |
| `checkin` | Check-in online, geração do bundle criptografado offline, validação TOTP (`±1` step de 30s), sync em lote (`syncOfflineCheckins`), detecção e alerta de `CONFLICT_OFFLINE`. |
| `antifraud` | Regras de risco (múltiplas contas/IP, rajada de recusas, velocidade de transferência, tentativas no limite CPF), pedidos `FLAGGED` para revisão do organizador e auditoria. |

### Fronteiras
- Um módulo **nunca** importa `infrastructure/` ou tabelas Drizzle de outro módulo.
- Comunicação síncrona: apenas via *Facade/Port* exportada em `index.ts`.
- Comunicação assíncrona: via *Domain Events* gravados em `outbox_events` na mesma transação e publicados no RabbitMQ pelo worker `outbox-relay`.

---

## 5. Modelagem de Dados

### 5.1 PostgreSQL (Drizzle ORM)

```mermaid
erDiagram
    users {
        uuid id PK
        string name
        string email UK
        string cpf_encrypted
        string cpf_hash UK
        string cpf_masked
        string password_hash
        string role
        timestamp created_at
    }

    events {
        uuid id PK
        uuid organizer_id FK
        string title
        string slug UK
        string status
        string cover_image_key
        jsonb map_layout_json
        timestamp sales_open_at
        timestamp starts_at
        int max_tickets_per_cpf
        int transfer_cutoff_hours
        int reservation_ttl_seconds
        int max_concurrent_buyers
        timestamp created_at
    }

    sectors {
        uuid id PK
        uuid event_id FK
        string name
        string kind
        int capacity
        numeric half_price_ratio
        int half_price_quota
        int half_price_reserved_count
        int half_price_sold_count
        jsonb svg_shape_json
        jsonb grid_config_json
    }

    seats {
        uuid id PK
        uuid sector_id FK
        string row_label
        int col_number
        string code
        string status
        boolean is_blocked
    }

    ticket_batches {
        uuid id PK
        uuid sector_id FK
        string name
        int sort_order
        int price_cents
        int capacity
        int reserved_count
        int sold_count
        string status
        timestamp starts_at
        timestamp ends_at
    }

    orders {
        uuid id PK
        uuid event_id FK
        uuid buyer_id FK
        string buyer_cpf_hash
        string status
        string fraud_status
        int total_cents
        string idempotency_key UK
        timestamp expires_at
        timestamp paid_at
        timestamp cancelled_at
        timestamp created_at
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid sector_id FK
        uuid batch_id FK
        uuid seat_id FK
        string pricing_tier
        int unit_price_cents
        string status
    }

    payments {
        uuid id PK
        uuid order_id FK
        string method
        string status
        int amount_cents
        string external_id UK
        string failure_reason
        jsonb metadata_json
        timestamp created_at
        timestamp updated_at
    }

    tickets {
        uuid id PK
        uuid order_item_id FK
        uuid event_id FK
        uuid sector_id FK
        uuid seat_id FK
        uuid owner_id FK
        string owner_cpf_hash
        string owner_name
        string pricing_tier
        string status
        string totp_secret_encrypted
        int transfer_version
        timestamp checked_in_at
        string checked_in_gate
        timestamp created_at
    }

    ticket_transfers {
        uuid id PK
        uuid ticket_id FK
        uuid from_user_id FK
        uuid to_user_id FK
        string to_cpf_hash
        int from_version
        int to_version
        timestamp created_at
    }

    event_cpf_quotas {
        uuid event_id PK
        string cpf_hash PK
        int reserved_count
        int owned_count
    }

    checkin_logs {
        uuid id PK
        uuid event_id FK
        uuid ticket_id FK
        uuid staff_user_id FK
        string gate_name
        string result
        boolean was_offline
        string client_scan_id UK
        timestamp scanned_at
        timestamp synced_at
    }

    queue_announcements {
        uuid id PK
        uuid event_id FK
        uuid organizer_id FK
        string message
        string severity
        timestamp created_at
    }

    outbox_events {
        uuid id PK
        string aggregate_type
        uuid aggregate_id
        string event_type
        jsonb payload_json
        jsonb trace_context_json
        string status
        int retry_count
        timestamp created_at
        timestamp published_at
    }

    fraud_signals {
        uuid id PK
        uuid order_id FK
        uuid user_id FK
        string rule_code
        int score_delta
        jsonb details_json
        timestamp created_at
    }

    users ||--o{ events : organizes
    events ||--o{ sectors : contains
    sectors ||--o{ seats : defines
    sectors ||--o{ ticket_batches : prices
    events ||--o{ orders : receives
    users ||--o{ orders : places
    orders ||--|{ order_items : holds
    ticket_batches ||--o{ order_items : bills
    seats ||--o{ order_items : locks
    orders ||--o{ payments : processes
    order_items ||--o| tickets : issues
    users ||--o{ tickets : owns
    tickets ||--o{ ticket_transfers : transfers
    tickets ||--o{ checkin_logs : validates
    events ||--o{ queue_announcements : broadcasts
    orders ||--o{ fraud_signals : triggers
```

#### Constraints e Índices Críticos

```sql
CREATE UNIQUE INDEX uq_active_seat_order_item
  ON order_items (seat_id)
  WHERE seat_id IS NOT NULL AND status IN ('RESERVED', 'SOLD');

CREATE INDEX idx_orders_expiring
  ON orders (expires_at)
  WHERE status = 'RESERVED';

CREATE INDEX idx_outbox_pending
  ON outbox_events (created_at)
  WHERE status = 'PENDING';
```

- `CHECK` em `ticket_batches`: `reserved_count >= 0 AND sold_count >= 0 AND reserved_count + sold_count <= capacity`.
- `CHECK` em `sectors`: `half_price_reserved_count >= 0 AND half_price_sold_count >= 0 AND half_price_reserved_count + half_price_sold_count <= half_price_quota`.
- Ordem determinística de `SELECT ... FOR UPDATE` (anti-deadlock): `ticket_batches` (`id ASC`) → `sectors` (`id ASC`) → `event_cpf_quotas` (`INSERT ... ON CONFLICT DO NOTHING` prévio) → `seats` (`id ASC`).

### 5.2 Redis

| Chave | Tipo | TTL | Finalidade |
| :--- | :--- | :--- | :--- |
| `wr:{eventId}:members` | `SET` | Até abertura + margem | Sala de Espera antes de `sales_open_at` |
| `lock:wr:open:{eventId}` | `STRING` | `60s` | Garante 1 worker executando o sorteio |
| `vq:{eventId}:queue` | `ZSET` | Duração da venda | Fila virtual ordenada por `score` |
| `vq:{eventId}:active` | `ZSET` | Score = `expiresAt` | Compradores admitidos atualmente |
| `vq:{eventId}:pass:{userId}` | `STRING` | `900s` (15 min) | *Queue Pass Token* obrigatório na reserva |
| `vq:{eventId}:rate` | `STRING` | `60s` | Vazão média para cálculo de ETA |
| `lock:seat:{seatId}` | `STRING` | `600s` (10 min) | Escudo rápido (`SET NX EX`) com token do dono |
| `idem:{scope}:{key}` | `STRING` | `86400s` (24h) | Cache de `Idempotency-Key` |
| `rl:{policy}:{identifier}` | `ZSET` / `STRING` | Janela | *Rate limiting* distribuído |
| `auth:rt:{familyId}` | `HASH` | `7d` | Família de Refresh Tokens (rotação/reuso) |
| `metrics:{eventId}:sales_1m` | `ZSET` | `120s` | Velocidade de vendas/min |
| `pubsub:queue:{eventId}` | Pub/Sub | — | Posições, admissão e avisos do organizador |
| `pubsub:seats:{eventId}:{sectorId}` | Pub/Sub | — | Updates de assentos agrupados (~1s) |
| `pubsub:organizer:{eventId}` | Pub/Sub | — | Métricas ao vivo e alertas de conflito |

### 5.3 RabbitMQ

| Exchange | Tipo | Fila | Routing Key | Uso |
| :--- | :--- | :--- | :--- | :--- |
| `events.topic` | `topic` | `q.payments.process` | `order.checkout_started` | Dispara cobrança no Mock Gateway |
| `events.topic` | `topic` | `q.tickets.issue` | `payment.approved` | Emite ingressos + `totp_secret` |
| `events.topic` | `topic` | `q.notifications.email` | `ticket.issued`, `ticket.transferred`, `order.refunded` | Envia e-mails (Mailpit) |
| `events.topic` | `topic` | `q.antifraud.evaluate` | `order.created`, `payment.failed`, `ticket.transferred` | Avalia risco e grava `fraud_signals` |
| `events.topic` | `topic` | `q.metrics.realtime` | `order.*`, `payment.*`, `checkin.conflict` | Atualiza métricas no Redis + Pub/Sub |
| `reservations.delay` | `direct` | `q.reservations.wait_10m` | `reservation.created` | Sem consumer; `x-message-ttl: 600000` → `events.topic` (`reservation.expire_check`) |
| `events.topic` | `topic` | `q.reservations.expire` | `reservation.expire_check` | Expira reserva se ainda `RESERVED` |
| `events.dlx` | `topic` | `q.dead_letter` | `#` | Mensagens após esgotar retries |

---

## 6. Fluxos Críticos

### 6.1 Sala de Espera → Sorteio Justo → Fila Virtual (SSE)

```mermaid
sequenceDiagram
    participant U as Comprador (Web/Mobile)
    participant API as API Express + Yoga
    participant R as Redis
    participant W as Worker Queue Admission

    U->>API: mutation joinWaitingRoom(eventId)
    API->>R: SADD wr:{eventId}:members userId
    U->>API: subscription queueStatus(eventId) [SSE]
    API-->>U: WAITING_ROOM (countdown)

    Note over W,R: Em sales_open_at (com lock distribuído)
    W->>R: SMEMBERS wr:{eventId}:members
    W->>W: Fisher-Yates com crypto.randomInt
    W->>R: ZADD vq:{eventId}:queue (score = 1..N)
    W->>R: PUBLISH pubsub:queue:{eventId} (QUEUE_OPENED)

    loop A cada 1s
        W->>R: Remove expirados de vq:{eventId}:active
        W->>R: ZPOPMIN vq:{eventId}:queue vagas
        W->>R: SET vq:{eventId}:pass:{userId} token EX 900
        W->>R: PUBLISH pubsub:queue:{eventId}
        API-->>U: SSE: position, etaSeconds, announcements ou ADMITTED + queuePass
    end
```

### 6.2 Reserva Temporária (10 min) & Expiração

```mermaid
sequenceDiagram
    participant U as Comprador
    participant API as API Express + Yoga
    participant R as Redis
    participant PG as PostgreSQL
    participant RMQ as RabbitMQ (Delay + Topic)
    participant W as Worker Expire/Sweeper

    U->>API: mutation reserveTickets [Idempotency-Key + Queue-Pass]
    API->>R: Checa idempotência + Queue-Pass + SET lock:seat:{id} NX EX 600
    alt Assento já travado no Redis
        API->>R: Lua unlock parcial
        API-->>U: Erro SEAT_UNAVAILABLE (~1ms)
    else Lock adquirido
        API->>PG: BEGIN -> SELECT FOR UPDATE (batches, sectors, cpf_quotas, seats)
        API->>PG: Valida lote, cota 40% meia, limite CPF e assento livre
        API->>PG: Atualiza reserved_count, cria order (+10m), verifica virada de lote
        API->>PG: Insere outbox_events (reservation.created + trace_context) -> COMMIT
        API->>R: PUBLISH pubsub:seats:{eventId}:{sectorId}
        API-->>U: Order RESERVED + expiresAt
    end

    RMQ-->>W: Após 10 min (backup: sweeper SQL a cada 30s)
    W->>PG: BEGIN -> SELECT order FOR UPDATE
    alt Ainda RESERVED e expires_at <= NOW()
        W->>PG: status = EXPIRED, decrementa reserved_count (devolve lote se sold < capacity)
        W->>PG: Insere outbox (reservation.expired) -> COMMIT
        W->>R: Lua DEL lock:seat:{id} + PUBLISH pubsub:seats (AVAILABLE)
    else Já PAID ou CANCELLED
        W->>PG: COMMIT (idempotente)
    end
```

### 6.3 Checkout, Webhook Idempotente & Emissão

```mermaid
sequenceDiagram
    participant U as Comprador
    participant API as API Express + Yoga
    participant PG as PostgreSQL
    participant GW as Mock Payment Gateway
    participant RMQ as RabbitMQ
    participant W as Worker Email/Metrics

    U->>API: mutation startCheckout(orderId, method) [Idempotency-Key]
    API->>PG: Valida RESERVED + expires_at > NOW(), cria payment PENDING
    API->>GW: POST /charges
    GW-->>API: 202 Accepted (externalId)
    API-->>U: payment PENDING

    GW->>API: POST /webhooks/payments (X-Webhook-Signature HMAC)
    API->>API: Valida HMAC (timingSafeEqual)
    API->>PG: BEGIN -> SELECT payment FOR UPDATE (ignora se já processado)
    alt APPROVED
        API->>PG: payment = APPROVED, order = PAID, reserved -> sold
        API->>PG: Emite tickets (totp_secret criptografado, version = 1)
        API->>PG: outbox (ticket.issued + trace_context) -> COMMIT
        API->>RMQ: Outbox Relay publica ticket.issued
        W-->>RMQ: Envia e-mail (Mailpit) + métricas
    else FAILED
        API->>PG: payment = FAILED (mantém reserva até expires_at)
        API->>PG: outbox (payment.failed) -> COMMIT
    end
```

### 6.4 Ciclo de Vida do Ingresso

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Pagamento aprovado (transfer_version = 1)
    ACTIVE --> ACTIVE : Transferência nominal (novo totp_secret, version + 1)
    ACTIVE --> CHECKED_IN : Leitura válida na portaria
    ACTIVE --> CANCELLED : Estorno ou cancelamento (assento retorna ao estoque)
    CHECKED_IN --> CONFLICT_FLAGGED : Sync offline detecta 2a entrada
    CONFLICT_FLAGGED --> [*]
    CANCELLED --> [*]
```

### 6.5 QR Dinâmico TOTP & Portaria Offline-First

```mermaid
sequenceDiagram
    participant B as App Comprador
    participant S as App Staff (Portaria)
    participant DB as SQLite Criptografado
    participant API as API Express + Yoga

    S->>API: query downloadEventCheckinBundle(eventId)
    API-->>S: Ingressos válidos (ticketId, ownerName, sectorId, version, totpSecret)
    S->>DB: Armazena com AES-256-GCM (chave no expo-secure-store)

    Note over B,S: Mesmo 100% OFFLINE
    B->>B: QR (30s): ticketId:transferVersion:TOTP(secret, step)
    S->>DB: Lê câmera -> busca ingresso + valida TOTP (+-30s) + setor + status
    S->>S: Feedback cor + som + vibração (Verde / Amarelo / Vermelho)
    S->>DB: Se Verde -> CHECKED_IN + enfileira pending_sync (clientScanId UUID)

    Note over S,API: Ao reconectar (ou a cada 10s online)
    S->>API: mutation syncOfflineCheckins(batch)
    API-->>S: Confirma + delta incremental (ou sinaliza CONFLICT_OFFLINE)
```

---

## 7. Observabilidade, LGPD & Chaos Engineering

- **Tracing ponta a ponta:** OpenTelemetry SDK + propagação W3C (`traceparent`/`tracestate`) persistida em `outbox_events.trace_context_json` e injetada nos headers AMQP do RabbitMQ → **Grafana Tempo**.
- **Logs unificados (LGPD):** **Pino** (JSON) → **OTel Collector** → **Grafana Loki** com `traceId`, `spanId`, `requestId`, `module`, `event`, `userId`, `orderId`, `cpfHash` (HMAC-SHA256) e `cpfMasked`. Redact obrigatório em `password`, `cpf`, `authorization`, `cookie`, `refreshToken`, `totpSecret`, `cardNumber` e `cvv`.
- **Métricas (Prometheus):**
  - *Sistema:* `http_requests_total`, `http_request_duration_seconds`, `graphql_resolver_duration_seconds`, pools Postgres/Redis, profundidade de filas/DLQ RabbitMQ, conexões SSE ativas, event-loop lag.
  - *Negócio:* `tickets_reserved_total`, `tickets_sold_total`, `tickets_expired_total`, `checkout_conversion_ratio`, `payments_failed_total{reason}`, `waiting_room_size`, `virtual_queue_depth`, `virtual_queue_wait_seconds`, `checkin_scans_total{result,offline}`, `checkin_conflicts_total`, `fraud_signals_total{rule}`.
- **Alertas (Grafana YAML):** falha de pagamento > 5% (2m), fila parada (30s), Outbox > 50 pendentes ou atraso > 15s, qualquer `CONFLICT_OFFLINE`, qualquer item na DLQ, latência `p95 > 1s` (2m).
- **Chaos Toggles (somente `NODE_ENV !== 'production'`):** latência de pagamento (ex.: 14s), taxa de recusa (ex.: 20%), duplicação de webhook (3x), pausa do worker da fila.
- **Carga (`k6`):** `opening-stampede.js`, `hot-seat-contention.js`, `half-price-and-cpf-limit.js`.

---

## 8. Estrutura do Monorepo

```text
eventos_tickets/
├── .agents/skills/          # backend-ddd, graphql-yoga, frontend-react-bem, mobile-expo, scale-infra, testing-quality
├── .github/workflows/       # CI via Turborepo
├── apps/
│   ├── api/                 # Express + GraphQL Yoga + módulos DDD + workers
│   ├── web/                 # Next.js (buyer + organizer) + Storybook
│   └── mobile/              # Expo (auth + buyer + staff)
├── packages/
│   ├── design-tokens/       # @eventos/design-tokens -> CSS/SCSS vars (web) e TS (mobile)
│   ├── graphql/             # @eventos/graphql -> operações + tipos Codegen
│   ├── eslint-config/       # @eventos/eslint-config -> flat config compartilhado
│   └── tsconfig/            # @eventos/tsconfig -> bases TypeScript strict
├── docs/
│   ├── architecture.md
│   └── sprints.md
├── infra/
│   ├── docker-compose.yml   # Profiles: core, observability, scale, loadtest
│   ├── nginx/
│   ├── otel/
│   ├── prometheus/
│   ├── loki/
│   ├── tempo/
│   ├── grafana/provisioning/
│   └── k6/
├── GEMINI.md
├── pnpm-workspace.yaml
└── turbo.json
```
