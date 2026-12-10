# `@eventos` — Plataforma de Eventos & Ingressos

Plataforma full-stack de venda de ingressos, fila virtual em tempo real, carteira TOTP offline, portaria offline-first, antifraude e observabilidade ponta a ponta.

## Arquitetura

```mermaid
flowchart LR
  Web["apps/web (Next.js)"] --> Nginx["Nginx LB + SSE"]
  Mobile["apps/mobile (Expo)"] --> Nginx
  Nginx --> API["apps/api (GraphQL Yoga + Express)"]
  API --> PG["PostgreSQL (Fonte da Verdade)"]
  API --> Redis["Redis (Locks + Fila Virtual)"]
  API --> RMQ["RabbitMQ (Outbox + Delay + DLX)"]
  RMQ --> Worker["Workers (Outbox, Antifraud, Sweeper)"]
  API --> OTel["OTel Collector"]
  Worker --> OTel
  OTel --> Tempo["Grafana Tempo"]
  API --> Prom["Prometheus (/metrics)"]
  Prom --> Grafana["Grafana LGTM"]
  Loki["Grafana Loki (Pino LGPD)"] --> Grafana
```

## Bounded Contexts (`apps/api`)

1. `identity` — Autenticação JWT, refresh token family, LGPD (`cpfHash` / `cpfMasked`).
2. `catalog` — Eventos, setores, assentos, lotes com virada automática.
3. `waiting-room` — Sala de espera, sorteio Fisher-Yates, fila virtual ZSET + SSE.
4. `ticketing` — Reserva com lock Redis + `SELECT ... FOR UPDATE`, cota 40% meia-entrada, limite por CPF, transferência com rotação TOTP.
5. `payments` — Checkout Pix/Cartão, Mock Gateway, webhooks HMAC idempotentes.
6. `checkin` — Carteira TOTP offline, scanner Staff offline-first com SQLite criptografado e resolução de conflitos (`CONFLICT_OFFLINE`).
7. `antifraud` — Avaliação de risco (`q.antifraud.evaluate`), `fraud_signals` e revisão no painel `(organizer)`.

## Execução por Profile Docker

```bash
# Core (Postgres, Redis, RabbitMQ, MinIO, Mailpit)
docker compose -f infra/docker-compose.yml --profile core up -d

# API + Worker + Mock Gateway
docker compose -f infra/docker-compose.yml --profile core --profile api up -d

# Observabilidade (OTel Collector, Prometheus, Loki, Tempo, Grafana)
docker compose -f infra/docker-compose.yml --profile core --profile observability up -d

# Escala Horizontal (Nginx LB + réplicas)
docker compose -f infra/docker-compose.yml --profile core --profile scale up -d --scale api=2 --scale worker=2
```

## Simulação de Crise (Chaos Engineering)

Disponível apenas quando `NODE_ENV !== 'production'` via `/chaos/config`:

- `latencyMs: 14000` — Simula lentidão no gateway e valida trace distribuído no Grafana Tempo.
- `failureRate: 0.2` — Dispara alerta de taxa de erro de pagamento > 5%.
- `pauseQueueWorker: true` — Pausa admissões na fila virtual para disparar alerta de 30s.

## Benchmarks `k6`

```bash
docker compose -f infra/docker-compose.yml --profile loadtest run --rm k6 run /scripts/hot-seat-contention.js
```
