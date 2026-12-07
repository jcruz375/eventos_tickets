# `infra/` — Infraestrutura Local (Docker Compose)

Configuração containerizada dividida em **profiles** para manter o desenvolvimento diário leve.

## Profile `core` (Sprint 0)

Sobe apenas os serviços essenciais:

- **PostgreSQL 16** (`5432`)
- **Redis 7** (`6379`)
- **RabbitMQ 3.13 Management** (`5672` / UI `15672`)
- **MinIO** (`9000` / Console `9001`)
- **Mailpit** (`1025` / UI `8025`)

## Profile `api` (API Containerizada)

Builda e sobe `@eventos/api` (`apps/api/Dockerfile`) conectada diretamente aos serviços do profile `core`:

- **API (`@eventos/api`)** (`4000` — `/health`, `/ready`, `/graphql`)

```powershell
docker compose -f infra/docker-compose.yml --profile core --profile api up -d --build
docker compose -f infra/docker-compose.yml --profile api logs -f
docker compose -f infra/docker-compose.yml --profile core --profile api down
```

_(Os profiles `observability`, `scale` e `loadtest` serão adicionados nas sprints correspondentes.)_

## Comandos

```powershell
docker compose -f infra/docker-compose.yml --profile core up -d
docker compose -f infra/docker-compose.yml --profile core ps
docker compose -f infra/docker-compose.yml --profile core logs -f
docker compose -f infra/docker-compose.yml --profile core down
```
