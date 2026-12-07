---
name: scale-infra
description: >-
  Guides infrastructure, concurrency, messaging, observability, chaos toggles,
  and load testing across infra/ and apps/api workers. Covers Docker Compose
  profiles, Redis locks/ZSET queues, RabbitMQ delay/DLX topology, transactional
  outbox with OpenTelemetry traceparent propagation, Pino LGPD logging, Grafana
  LGTM dashboards/alerts, Nginx SSE load balancing, Mock Payment Gateway, and k6
  benchmarks. Use this skill when working on infra/, workers, Redis, RabbitMQ,
  observability, chaos testing, or k6 scripts.
---

# Escala, Mensageria & Observabilidade (`infra/` + workers)

## Docker Compose Profiles (`infra/docker-compose.yml`)

| Profile | Serviços | Comando |
| :--- | :--- | :--- |
| `core` | `postgres`, `redis`, `rabbitmq`, `minio`, `mailpit` | `docker compose -f infra/docker-compose.yml --profile core up -d` |
| `observability` | `otel-collector`, `prometheus`, `loki`, `tempo`, `grafana` | `... --profile core --profile observability up -d` |
| `scale` | `nginx`, `api` (2–3 réplicas), `worker` (2 réplicas), `mock-gateway` | `... --profile core --profile scale up -d --scale api=2 --scale worker=2` |
| `loadtest` | `k6` | `docker compose -f infra/docker-compose.yml --profile loadtest run --rm k6 run /scripts/<arquivo>.js` |

## Redis — Chaves, Locks e Fila Virtual

- **Liberação segura de lock (`lock:seat:{seatId}`):** sempre usar script **Lua** comparando o `token` antes de executar `DEL`, para nunca remover o lock de outro comprador caso o TTL tenha expirado:
  ```lua
  if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
  else
    return 0
  end
  ```
- **Chaves canônicas** (ver tabela completa em `docs/architecture.md` §4.2):
  - `wr:{eventId}:members` (`SET`) · `vq:{eventId}:queue` (`ZSET`) · `vq:{eventId}:active` (`ZSET`)
  - `vq:{eventId}:pass:{userId}` (`STRING` TTL `900s`)
  - `lock:seat:{seatId}` (`STRING NX EX 600`)
  - `idem:{scope}:{key}` (`STRING EX 86400`)
  - `rl:{policy}:{identifier}` (rate limiting)
  - `auth:rt:{familyId}` (`HASH` TTL `7d`)
- **Sorteio justo na abertura (`sales_open_at`):** adquirir lock distribuído (`lock:wr:open:{eventId}`) para que **exatamente 1 worker** embaralhe `wr:{eventId}:members` com **Fisher-Yates usando `crypto.randomInt`** e insira em `vq:{eventId}:queue` com scores `1..N`. Quem chegar depois entra com `N + timestampMs`.

## Transactional Outbox & Propagação de Trace (W3C)

1. Na mesma transação Drizzle da mudança de estado, gravar `outbox_events` (`status = 'PENDING'`) incluindo `trace_context_json` obtido via `propagation.inject(context.active(), carrier)` do OpenTelemetry.
2. O worker `outbox-relay` busca lotes com `SELECT ... FROM outbox_events WHERE status = 'PENDING' ORDER BY created_at ASC FOR UPDATE SKIP LOCKED LIMIT 50`.
3. Publica no RabbitMQ injetando `traceparent` e `tracestate` nos `headers` AMQP (e `messageId = event.id`, `persistent = true`).
4. Todo *consumer* RabbitMQ:
   - Extrai o contexto via `propagation.extract(...)` para continuar o **mesmo trace** no Grafana Tempo.
   - É **100% idempotente** (tolera entrega *at-least-once* / mensagem duplicada).
   - Em falha transitória: retry com backoff exponencial até `N` tentativas; após esgotar, encaminha para `events.dlx` → `q.dead_letter`.

## RabbitMQ — Expiração de Reservas (Defesa Dupla)
- Exchange `reservations.delay` (`direct`) → fila `q.reservations.wait_10m` (`x-message-ttl: 600000`, `x-dead-letter-exchange: events.topic`, `x-dead-letter-routing-key: reservation.expire_check`, **sem consumer**).
- Backup obrigatório: worker `reservation-sweeper` roda a cada `30s` varrendo `orders WHERE status = 'RESERVED' AND expires_at <= NOW()` com `FOR UPDATE SKIP LOCKED`.

## Logs Pino (LGPD) → Loki
- Sempre estruturado em JSON com: `traceId`, `spanId`, `requestId`, `module`, `event`, `userId`, `orderId`, `cpfHash`, `cpfMasked`.
- Configurar `redact` no Pino removendo: `*.password`, `*.cpf`, `*.authorization`, `*.cookie`, `*.refreshToken`, `*.totpSecret`, `*.cardNumber`, `*.cvv`.
- **Nunca** logar CPF em texto puro. Usar helper `hashCpf(cpf)` (HMAC-SHA256 com `CPF_HASH_PEPPER`).

## Métricas Prometheus & Alertas Grafana
- Provisionar datasources, dashboards e regras de alerta em `infra/grafana/provisioning/` (versionados em YAML/JSON).
- Alertas obrigatórios:
  1. Falha de pagamento > `5%` em `2m`.
  2. `virtual_queue_depth > 0` com `0` admissões em `30s`.
  3. `outbox_events` `PENDING` > `50` ou atraso > `15s`.
  4. Qualquer incremento em `checkin_conflicts_total`.
  5. Qualquer mensagem em `q.dead_letter`.
  6. Latência `p95` HTTP > `1s` por `2m`.

## Nginx Load Balancer + SSE
- Upstream distribuindo entre réplicas `api`.
- Em `/graphql`, desabilitar buffering para SSE funcionar em tempo real:
  ```nginx
  proxy_http_version 1.1;
  proxy_set_header Connection "";
  proxy_buffering off;
  proxy_cache off;
  proxy_read_timeout 3600s;
  ```

## Mock Payment Gateway & Chaos Toggles
- Simula Pix e Cartão chamando `POST /webhooks/payments` de forma assíncrona com header de assinatura HMAC (`X-Webhook-Signature`).
- Endpoints de caos (**somente quando `NODE_ENV !== 'production'`**):
  - `latencyMs`: atrasar aprovação (ex.: `14000` para validar trace no Tempo).
  - `failureRate`: percentual de recusa (`0..1`, ex.: `0.2` para disparar alerta >5%).
  - `duplicateWebhookCount`: enviar o mesmo webhook `N` vezes (provar idempotência).
  - `pauseQueueWorker`: pausar admissão da fila (disparar alerta de 30s).

## Scripts `k6` (`infra/k6/`)
1. `opening-stampede.js` — 500–1.000 VUs na abertura da sala de espera.
2. `hot-seat-contention.js` — 200 VUs tentando a mesma cadeira (assert: **1 sucesso, 199 rejeições, 0 overselling**).
3. `half-price-and-cpf-limit.js` — concorrência tentando furar cota 40% e limite por CPF.

## Verificação
- Validar sintaxe: `docker compose -f infra/docker-compose.yml --profile core --profile observability --profile scale config -q`.
- Confirmar no Grafana: log no Loki contém `traceId` clicável para o trace no Tempo, **zero** CPFs em texto puro e `traceparent` unificando HTTP + Worker.
