# `infra/` — Infraestrutura Local (Docker Compose)

Configuração containerizada dividida em **profiles** para manter o desenvolvimento diário leve.

## Profile `core` (Sprint 0)

Sobe apenas os serviços essenciais:
- **PostgreSQL 16** (`5432`)
- **Redis 7** (`6379`)
- **RabbitMQ 3.13 Management** (`5672` / UI `15672`)
- **MinIO** (`9000` / Console `9001`)
- **Mailpit** (`1025` / UI `8025`)

*(Os profiles `observability`, `scale` e `loadtest` serão adicionados nas sprints correspondentes.)*

## Comandos

```powershell
docker compose -f infra/docker-compose.yml --profile core up -d
docker compose -f infra/docker-compose.yml --profile core ps
docker compose -f infra/docker-compose.yml --profile core logs -f
docker compose -f infra/docker-compose.yml --profile core down
```
